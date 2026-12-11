import { DEFAULT_COUNTRY } from "@/lib/config";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { incrementUsage } from "@/lib/usage";
import {
  buildLebanonSearchQueries,
  buildSerperSearchQueries,
  searchGoogleForStores,
  searchSerperForStores,
  isShopifyStore,
  isLocalStore,
  extractStoreName,
  normalizeStoreUrl,
  isExcludedDomain,
} from "@/lib/discovery/search";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { niche, country, limit = 10, customUrls, mode = "auto" } = body;

    const results: Array<{
      shopifyUrl: string;
      storeName: string;
      niche: string;
      country: string;
      status: "created" | "existing" | "error" | "not_shopify";
      id?: string;
      snippet?: string;
    }> = [];

    if (mode === "manual" && customUrls?.length) {
      // Manual URL import — check each URL for Shopify signals
      for (const rawUrl of customUrls.slice(0, limit)) {
        const shopifyUrl = normalizeStoreUrl(rawUrl.trim());
        if (!shopifyUrl) continue;

        try {
          const shopify = await isShopifyStore(shopifyUrl);
          if (!shopify) {
            results.push({ shopifyUrl, storeName: shopifyUrl, niche: niche || "Unknown", country: country || DEFAULT_COUNTRY, status: "not_shopify" });
            continue;
          }

          const storeName = new URL(shopifyUrl).hostname.replace("www.", "").split(".")[0];
          const result = await upsertLead(shopifyUrl, formatName(storeName), niche || "Unknown", country || DEFAULT_COUNTRY, "MANUAL_IMPORT");
          results.push({ ...result, snippet: undefined });
        } catch {
          results.push({ shopifyUrl, storeName: shopifyUrl, niche: niche || "Unknown", country: country || DEFAULT_COUNTRY, status: "error" });
        }
      }
    } else {
      // Auto discovery via Google Custom Search
      const googleApiKey = process.env.GOOGLE_SEARCH_API_KEY;
      const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;
      const serperApiKey = process.env.SERPER_API_KEY;

      if (!googleApiKey && !serperApiKey) {
        return NextResponse.json({
          error: "SEARCH_NOT_CONFIGURED",
          message: "No search API configured. Add GOOGLE_SEARCH_API_KEY or SERPER_API_KEY to .env.local",
        }, { status: 400 });
      }

      const targetNiche = niche || "Fashion & Apparel";
      const targetCountry = country || DEFAULT_COUNTRY;
      const seen = new Set<string>();
      const candidates: Array<{ url: string; title: string; snippet: string }> = [];

      // Serper takes priority; fall back to Google only if Serper not configured
      const useSerper = !!serperApiKey;
      const useGoogle = !useSerper && !!(googleApiKey && searchEngineId);
      const engine = useSerper ? "Serper" : useGoogle ? "Google" : "none";
      console.log(`[Discovery] Engine: ${engine} | Niche: ${targetNiche} | Country: ${targetCountry} | Limit: ${limit}`);

      if (engine === "none") {
        return NextResponse.json({ error: "SEARCH_NOT_CONFIGURED", message: "No search API configured." }, { status: 400 });
      }

      const queries = useSerper
        ? buildSerperSearchQueries(targetNiche, targetCountry)
        : buildLebanonSearchQueries(targetNiche);

      await incrementUsage("usage_discoveries_run");

      // Pre-load all existing lead URLs so we can skip them entirely
      const existingLeads = await db.lead.findMany({ select: { shopifyUrl: true, id: true, storeName: true } });
      const existingUrlSet = new Set(existingLeads.map((l) => normalizeStoreUrl(l.shopifyUrl)));

      // Use up to 6 queries — more chances to find genuinely new stores
      for (const query of queries.slice(0, 6)) {
        if (candidates.length >= limit * 4) break;
        console.log(`[Discovery] Searching: "${query}"`);
        const searchResults = useSerper
          ? await searchSerperForStores(query, serperApiKey!)
          : await searchGoogleForStores(query, googleApiKey!, searchEngineId!);

        if (searchResults.length > 0) {
          await incrementUsage("usage_serper_searches");
        }
        console.log(`[Discovery] Got ${searchResults.length} results`);
        for (const r of searchResults) {
          const normalized = normalizeStoreUrl(r.url);
          if (!seen.has(normalized) && !isExcludedDomain(normalized)) {
            seen.add(normalized);
            // Skip URLs already in the CRM entirely — don't even verify them
            if (existingUrlSet.has(normalized)) {
              console.log(`[Discovery] Skipping known lead: ${normalized}`);
              continue;
            }
            candidates.push({ url: normalized, title: r.title, snippet: r.snippet });
          }
        }
        await new Promise((r) => setTimeout(r, 300));
      }

      console.log(`[Discovery] New candidates after skipping known: ${candidates.length}`);

      // Check each new candidate — must pass Shopify + locality checks
      let newFound = 0;
      for (const candidate of candidates) {
        if (newFound >= limit) break;
        try {
          console.log(`[Discovery] Checking: ${candidate.url}`);

          const [shopify, local] = await Promise.all([
            isShopifyStore(candidate.url),
            isLocalStore(candidate.url, targetCountry),
          ]);

          console.log(`[Discovery] ${candidate.url} → isShopify:${shopify} isLocal:${local}`);
          if (!shopify || !local) {
            if (!shopify) results.push({ shopifyUrl: candidate.url, storeName: extractStoreName(candidate.url, candidate.title), niche: targetNiche, country: targetCountry, status: "not_shopify", snippet: candidate.snippet });
            continue;
          }

          const storeName = extractStoreName(candidate.url, candidate.title);
          console.log(`[Discovery] ✅ Saving: ${storeName}`);
          const result = await upsertLead(candidate.url, storeName, targetNiche, targetCountry, "SERPER_SEARCH");
          console.log(`[Discovery] Saved: ${storeName} → ${result.status}`);
          results.push({ ...result, snippet: candidate.snippet });
          newFound++;
        } catch (e) {
          console.error(`[Discovery] ERROR for ${candidate.url}:`, e);
        }
      }

      // Append existing leads as context (not counted in quota)
      const existingResults = existingLeads
        .filter((l) => seen.has(normalizeStoreUrl(l.shopifyUrl)))
        .slice(0, 5)
        .map((l) => ({
          shopifyUrl: l.shopifyUrl,
          storeName: l.storeName,
          niche: targetNiche,
          country: targetCountry,
          status: "existing" as const,
          id: l.id,
        }));
      results.push(...existingResults);

      console.log(`[Discovery] Done. New: ${newFound}, Shown existing: ${existingResults.length}`);
    }

    const created = results.filter((r) => r.status === "created").length;
    const existing = results.filter((r) => r.status === "existing").length;
    const notShopify = results.filter((r) => r.status === "not_shopify").length;

    return NextResponse.json({ results, created, existing, notShopify, total: results.length });
  } catch (error) {
    console.error("Discovery error:", error);
    return NextResponse.json({ error: "Discovery failed" }, { status: 500 });
  }
}

async function upsertLead(shopifyUrl: string, storeName: string, niche: string, country: string, source: string) {
  const existing = await db.lead.findUnique({ where: { shopifyUrl } });
  if (existing) return { shopifyUrl, storeName, niche, country, status: "existing" as const, id: existing.id };

  const lead = await db.lead.create({
    data: { shopifyUrl, storeName, niche, country, source, tags: "[]" },
  });
  await db.activity.create({
    data: { leadId: lead.id, type: "LEAD_DISCOVERED", title: "Lead discovered", description: `${storeName} found via ${source}` },
  });
  return { shopifyUrl, storeName, niche, country, status: "created" as const, id: lead.id };
}

function formatName(slug: string): string {
  return slug.split(/[-_]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
