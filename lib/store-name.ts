/**
 * Turn a raw page title into the store's actual name.
 *   "About us - TRENDYTRENDS"                         -> "Trendytrends"
 *   "All Brands Factory Outlet Lebanon | Discover..." -> "All Brands Factory Outlet"
 *   "Home – Metas Lebanon"                            -> "Metas"
 * Uses the domain as a tie-breaker: the real name usually appears in the domain.
 */

const GENERIC_SEGMENT =
  /^(home|homepage|home page|about|about us|about the brand|our story|welcome|welcome to|shop|shop all|shop now|online store|online shop|official site|official store|official website|my store|store|contact|contact us|products?|collections?|all products|powered by shopify|shopify|log ?in|cart|terms( of service| and conditions| & conditions)?|privacy policy|refund policy|return policy|shipping policy|contact information|contact info|معلومات الاتصال|اتصل بنا|سياسة الخصوصية|الرئيسية|من نحن|متجر)$/i;

const TAGLINE_WORDS = /\b(discover|best|quality|free shipping|shop now|buy|premium|welcome|online|leading|luxury|affordable|official)\b/i;
const LOCATION_SUFFIX = /\s+(lebanon|leb|lb|beirut|لبنان)$/i;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, "");

function domainLabel(url: string): string {
  try {
    const host = new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, "");
    return host.split(".")[0];
  } catch {
    return "";
  }
}

function isTagline(seg: string): boolean {
  const words = seg.split(/\s+/).filter(Boolean);
  if (/(\.\.\.|…)$/.test(seg)) return true;
  if (words.length > 5) return true;
  return words.length > 3 && TAGLINE_WORDS.test(seg);
}

function prettify(raw: string, labelNorm = ""): string {
  let name = raw.replace(/\s+/g, " ").trim().replace(/^[\s\-–—|:•·]+|[\s\-–—|:•·]+$/g, "");
  // Remove a trailing country/city word if something real is left
  // (but keep it when the domain itself contains it, e.g. levorabeirut.com)
  const stripped = name.replace(LOCATION_SUFFIX, "");
  const locationInDomain = labelNorm && norm(name).includes(labelNorm) && labelNorm.length > norm(stripped).length;
  if (stripped.length >= 3 && !GENERIC_SEGMENT.test(stripped) && !locationInDomain) name = stripped;
  // SHOUTING names (TRENDYTRENDS) -> Title Case; keep short acronyms (UPS, KEC)
  if (name.length > 5 && name === name.toUpperCase() && /[A-Z]/.test(name)) {
    name = name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  }
  return name;
}

function nameFromDomain(label: string): string {
  if (!label) return "";
  const parts = label.split(/[-_]+/).filter(Boolean);
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
}

export function cleanStoreName(rawName: string, url: string): string {
  const raw = (rawName || "").trim();
  const label = domainLabel(url);
  const labelNorm = norm(label);

  // "Waf Store Lebanon is a Lebanese Online Store" -> "Waf Store Lebanon"
  const beforeIs = raw.split(/\s+(?:is|are)\s+(?:a|an|the)\s+/i)[0];
  const segments = beforeIs
    .split(/\s+[-|–—:•·]\s+|\s*[|•·]\s*|\s+[–—]\s+|:\s+/)
    .map((s) => s.trim().replace(/^(welcome to|welcome|about)\s+/i, ""))
    .filter((s) => s && !GENERIC_SEGMENT.test(s));

  const usable = segments.filter((s) => !isTagline(s));

  // 1. A segment that matches the domain is almost certainly the brand
  if (labelNorm.length >= 3) {
    const hit = usable.find((s) => matchesDomain(s, labelNorm));
    if (hit) return prettify(hit, labelNorm);
  }

  // 2. No usable domain to compare with: trust the first clean segment
  if (labelNorm.length < 3 && usable[0]) return prettify(usable[0], labelNorm);

  // 3. A title that doesn't resemble the domain is usually a product or collection
  //    ("Dark-Wash Wide-Leg Jeans" on boutique55official.com): use the domain instead
  const fromDomain = nameFromDomain(label);
  return fromDomain || prettify(raw) || "your store";
}

/** Does this name look like it belongs to the domain? (brand tokens appear in the domain) */
function matchesDomain(name: string, labelNorm: string): boolean {
  const n = norm(name);
  if (n.length >= 3 && (n.includes(labelNorm) || labelNorm.includes(n))) return true;
  return name
    .toLowerCase()
    .split(/[^a-z0-9؀-ۿ]+/)
    .some((t) => t.length >= 4 && labelNorm.includes(t));
}

/** Pull brand-ish names out of a homepage: og:site_name and JSON-LD Organization/WebSite name. */
export function brandNamesFromHtml(html: string): string[] {
  const out: string[] = [];
  const og = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i);
  if (og) out.push(og[1]);
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (node: unknown): void => {
        if (Array.isArray(node)) return node.forEach(walk);
        if (node && typeof node === "object") {
          const o = node as Record<string, unknown>;
          const type = String(o["@type"] ?? "");
          if (/organization|website|store/i.test(type) && typeof o.name === "string") out.push(o.name);
          Object.values(o).forEach(walk);
        }
      };
      walk(JSON.parse(m[1]));
    } catch { /* ignore bad JSON-LD */ }
  }
  return out.map((s) => s.replace(/&amp;/g, "&").trim()).filter(Boolean);
}

/**
 * Best store name from everything we know. Candidates (stored name, homepage title,
 * og:site_name, JSON-LD) are cleaned; the first one that matches the domain wins,
 * otherwise the domain itself.
 */
export function bestStoreName(opts: { url: string; storeName?: string | null; pageTitle?: string | null; brandNames?: string[] }): string {
  const labelNorm = norm(domainLabel(opts.url));
  const candidates = [...(opts.brandNames ?? []), opts.pageTitle ?? "", opts.storeName ?? ""].filter(Boolean);
  const fromDomain = nameFromDomain(domainLabel(opts.url));
  for (const c of candidates) {
    const cleaned = cleanStoreName(c, opts.url);
    // Skip candidates that fell back to the domain: a later one may still carry the real brand
    if (cleaned !== fromDomain && (labelNorm.length < 3 || matchesDomain(cleaned, labelNorm))) return cleaned;
  }
  return fromDomain || cleanStoreName("", opts.url);
}

/** True when a stored name actually resembles the store's domain (i.e. it is not a product or page title). */
export function nameMatchesDomain(name: string, url: string): boolean {
  const labelNorm = norm(domainLabel(url));
  return labelNorm.length < 3 || matchesDomain(name, labelNorm);
}
