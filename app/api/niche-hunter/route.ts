import { DEFAULT_COUNTRY } from "@/lib/config";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { incrementUsage } from "@/lib/usage";
import {
  buildNicheHunterQueries,
  findSubNiche,
  getStoreSnapshot,
  isRelevantToSubNiche,
  isStrictlyLocalStore,
  COUNTRY_CONFIG,
} from "@/lib/discovery/niche-hunter";
import {
  searchSerperForStores,
  isShopifyStore,
  extractStoreName,
  normalizeStoreUrl,
  isExcludedDomain,
} from "@/lib/discovery/search";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { categoryLabel, subNicheLabel, country = DEFAULT_COUNTRY, limit = 8, page = 1 } = await req.json();

    if (!categoryLabel || !subNicheLabel) {
      return NextResponse.json({ error: "categoryLabel and subNicheLabel are required" }, { status: 400 });
    }

    const serperApiKey = process.env.SERPER_API_KEY;
    if (!serperApiKey) {
      return NextResponse.json({ error: "SERPER_API_KEY not configured" }, { status: 400 });
    }

    const found = findSubNiche(categoryLabel, subNicheLabel);
    if (!found) {
      return NextResponse.json(
        { error: `Sub-niche "${subNicheLabel}" not found in "${categoryLabel}"` },
        { status: 404 },
      );
    }

    const { subNiche, category } = found;
    const skipLocality = subNiche.skipLocalityCheck || category.globalSearch;

    const queries = buildNicheHunterQueries(subNiche, country, category.globalSearch);
    console.log(
      `[NicheHunter] ${categoryLabel} > ${subNicheLabel} | Country: ${country} | skipLocality: ${skipLocality} | Queries: ${queries.length}`,
    );

    // Pre-load existing leads to skip them
    const existingLeads = await db.lead.findMany({
      select: { shopifyUrl: true, id: true, storeName: true },
    });
    const existingUrlSet = new Set(existingLeads.map((l) => normalizeStoreUrl(l.shopifyUrl)));

    const seen = new Set<string>();
    const candidates: Array<{ url: string; title: string; snippet: string }> = [];

    await incrementUsage("usage_discoveries_run");

    // Run all queries, collect candidates
    const isPoolHunt = !!subNiche.productCountRange;
    const maxCandidates = isPoolHunt ? 160 : limit * 6;
    // `page` lets repeated sweeps dig deeper into Google results (pool hunts use 2 pages per sweep)
    const pages = isPoolHunt ? [page * 2 - 1, page * 2] : [page];
    const searchJobs = pages.flatMap((pg) => queries.map((query) => ({ query, pg })));

    const gl = skipLocality ? "us" : (COUNTRY_CONFIG[country]?.tld ?? ".lb").replace(".", "");
    // Searches are independent: run them in parallel batches instead of one by one
    for (let i = 0; i < searchJobs.length && candidates.length < maxCandidates; i += 6) {
      const batch = searchJobs.slice(i, i + 6);
      const batchResults = await Promise.all(
        batch.map(({ query, pg }) => searchSerperForStores(query, serperApiKey, gl, pg)),
      );
      for (const searchResults of batchResults) {
        if (searchResults.length > 0) await incrementUsage("usage_serper_searches");
        for (const r of searchResults) {
          const normalized = normalizeStoreUrl(r.url);
          if (
            !seen.has(normalized) &&
            !isExcludedDomain(normalized) &&
            !existingUrlSet.has(normalized)
          ) {
            seen.add(normalized);
            candidates.push({ url: normalized, title: r.title, snippet: r.snippet });
          }
        }
      }
    }

    console.log(`[NicheHunter] ${candidates.length} new candidates to verify`);

    const results: Array<{
      shopifyUrl: string;
      storeName: string;
      status: "created" | "existing" | "not_shopify" | "wrong_size" | "off_niche" | "error";
      id?: string;
      snippet?: string;
      productCount?: number;
    }> = [];

    let newFound = 0;

    // Catalogue-size hunts: check /products.json for the whole pool in parallel first
    // (it also proves "Shopify + real shop"), so only in-range stores go through the slow checks.
    const snapCache = new Map<string, Awaited<ReturnType<typeof getStoreSnapshot>>>();
    let toVerify = candidates;
    if (subNiche.productCountRange) {
      const [min, max] = subNiche.productCountRange;
      const keep: typeof candidates = [];
      for (let i = 0; i < candidates.length; i += 12) {
        const batch = candidates.slice(i, i + 12);
        const snaps = await Promise.all(batch.map((c) => getStoreSnapshot(c.url)));
        batch.forEach((c, j) => {
          snapCache.set(c.url, snaps[j]);
          const n = snaps[j].productCount;
          if (n && n >= min && n <= max) keep.push(c);
        });
      }
      console.log(`[NicheHunter] ${keep.length}/${candidates.length} candidates have ${min}-${max} products`);
      toVerify = keep;
    }

    // Verification network calls (Shopify check, locality, /products.json) run 5 candidates at a time
    const shopifyCache = new Map<string, boolean>();
    const localCache = new Map<string, boolean>();
    const warm = async (c: { url: string }) => {
      const [shopify, local, snap] = await Promise.all([
        isShopifyStore(c.url).catch(() => false),
        skipLocality ? Promise.resolve(true) : isStrictlyLocalStore(c.url, country).catch(() => false),
        snapCache.has(c.url) ? Promise.resolve(snapCache.get(c.url)!) : getStoreSnapshot(c.url),
      ]);
      shopifyCache.set(c.url, shopify);
      localCache.set(c.url, local);
      snapCache.set(c.url, snap);
    };

    for (let idx = 0; idx < toVerify.length; idx++) {
      const candidate = toVerify[idx];
      if (newFound >= limit) break;

      if (!shopifyCache.has(candidate.url)) {
        await Promise.all(toVerify.slice(idx, idx + 5).filter((c) => !shopifyCache.has(c.url)).map(warm));
      }

      try {
        // 1. Verify it's a Shopify store
        const shopify = shopifyCache.get(candidate.url) ?? (await isShopifyStore(candidate.url));
        if (!shopify) {
          results.push({
            shopifyUrl: candidate.url,
            storeName: extractStoreName(candidate.url, candidate.title),
            status: "not_shopify",
            snippet: candidate.snippet,
          });
          continue;
        }

        // 2. Verify locality (skip for Smart Hunt / global sub-niches)
        if (!skipLocality) {
          const local = localCache.get(candidate.url) ?? (await isStrictlyLocalStore(candidate.url, country));
          if (!local) {
            console.log(`[NicheHunter] Skipping non-local: ${candidate.url}`);
            continue;
          }
        }

        // 3. Verify niche relevance + product count (one /products.json fetch)
        let productCount: number | null = null;
        {
          const snap = snapCache.get(candidate.url) ?? (await getStoreSnapshot(candidate.url));
          productCount = snap.productCount;

          // Must be a real shop: /products.json readable with at least one product
          if (!productCount) {
            console.log(`[NicheHunter] Not ecom (no products): ${candidate.url}`);
            results.push({
              shopifyUrl: candidate.url,
              storeName: extractStoreName(candidate.url, candidate.title),
              status: "off_niche",
              snippet: candidate.snippet,
            });
            continue;
          }

          if (subNiche.productCountRange) {
            const [min, max] = subNiche.productCountRange;
            if (productCount < min || productCount > max) {
              console.log(
                `[NicheHunter] Wrong size: ${candidate.url} has ${productCount} products (want ${min}-${max})`,
              );
              results.push({
                shopifyUrl: candidate.url,
                storeName: extractStoreName(candidate.url, candidate.title),
                status: "wrong_size",
                productCount,
                snippet: candidate.snippet,
              });
              continue;
            }
          }

          if (subNiche.match) {
            const text = `${candidate.title} ${candidate.snippet} ${snap.catalogText}`;
            if (!isRelevantToSubNiche(subNiche, text)) {
              console.log(`[NicheHunter] Off-niche: ${candidate.url}`);
              results.push({
                shopifyUrl: candidate.url,
                storeName: extractStoreName(candidate.url, candidate.title),
                status: "off_niche",
                snippet: candidate.snippet,
              });
              continue;
            }
          }
        }

        // 4. Check if already in DB (could have been added between pre-load and now)
        const storeName = extractStoreName(candidate.url, candidate.title);
        const existing = await db.lead.findUnique({ where: { shopifyUrl: candidate.url } });

        if (existing) {
          results.push({
            shopifyUrl: candidate.url,
            storeName: existing.storeName,
            status: "existing",
            id: existing.id,
            snippet: candidate.snippet,
            productCount: productCount ?? undefined,
          });
          continue;
        }

        // 5. Save to DB
        const lead = await db.lead.create({
          data: {
            shopifyUrl: candidate.url,
            storeName,
            niche: `${categoryLabel} > ${subNicheLabel}`,
            country: skipLocality ? "Global" : country,
            source: "NICHE_HUNTER",
            tags: "[]",
          },
        });

        await db.activity.create({
          data: {
            leadId: lead.id,
            type: "LEAD_DISCOVERED",
            title: "Lead discovered via Niche Hunter",
            description: `${storeName} found in "${subNicheLabel}" (${categoryLabel})${productCount !== null ? ` — ${productCount} products` : ""}`,
          },
        });

        results.push({
          shopifyUrl: candidate.url,
          storeName,
          status: "created",
          id: lead.id,
          snippet: candidate.snippet,
          productCount: productCount ?? undefined,
        });
        newFound++;

        console.log(
          `[NicheHunter] ✅ Saved: ${storeName}${productCount !== null ? ` (${productCount} products)` : ""}`,
        );
      } catch (e) {
        console.error(`[NicheHunter] Error for ${candidate.url}:`, e);
        results.push({ shopifyUrl: candidate.url, storeName: candidate.url, status: "error" });
      }
    }

    const created = results.filter((r) => r.status === "created").length;
    const existing = results.filter((r) => r.status === "existing").length;

    return NextResponse.json({
      results,
      created,
      existing,
      total: results.length,
      subNiche: subNicheLabel,
      category: categoryLabel,
    });
  } catch (error) {
    console.error("[NicheHunter] Fatal error:", error);
    return NextResponse.json({ error: "Niche Hunter failed" }, { status: 500 });
  }
}
