import { cleanStoreName } from "@/lib/store-name";
export interface DiscoveredStore {
  shopifyUrl: string;
  storeName: string;
  niche: string;
  country: string;
  source: string;
  snippet?: string;
}

const SHOPIFY_SIGNALS = [
  "myshopify.com",
  "cdn.shopify.com",
  "Shopify.theme",
  "shopify-section",
  "window.Shopify",
  "powered by shopify",
  "/cart.js",
  "shopify_pay",
];

export async function isShopifyStore(url: string): Promise<boolean> {
  // Quick check: myshopify.com subdomain is 100% Shopify
  try {
    const hostname = new URL(url).hostname;
    if (hostname.endsWith(".myshopify.com")) return true;
  } catch {
    return false;
  }

  // Check /products.json — only works on Shopify stores
  try {
    const productsUrl = `${url.replace(/\/$/, "")}/products.json?limit=1`;
    const res = await fetch(productsUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.products)) return true;
    }
  } catch {
    // fall through to HTML check
  }

  // HTML signal check
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      signal: AbortSignal.timeout(10000),
    });
    const html = (await res.text()).toLowerCase();
    return SHOPIFY_SIGNALS.some((s) => html.includes(s.toLowerCase()));
  } catch {
    return false;
  }
}

export function buildLebanonSearchQueries(niche: string): string[] {
  const nicheKeywords: Record<string, string[]> = {
    "Fashion & Apparel": ["fashion", "clothing", "boutique", "أزياء", "ملابس"],
    "Beauty & Cosmetics": ["beauty", "cosmetics", "skincare", "makeup", "جمال", "مستحضرات"],
    "Health & Wellness": ["health", "wellness", "supplements", "fitness", "صحة"],
    "Food & Beverage": ["food", "chocolate", "coffee", "sweets", "طعام", "شوكولا"],
    "Home & Garden": ["home decor", "furniture", "interiors", "ديكور", "منزل"],
    "Jewelry & Accessories": ["jewelry", "accessories", "handmade", "مجوهرات", "اكسسوار"],
    "Sports & Outdoors": ["sports", "fitness", "outdoor", "رياضة"],
    "Baby & Kids": ["baby", "kids", "children", "أطفال"],
    "Art & Crafts": ["handmade", "art", "crafts", "design", "يدوية"],
    "Pet Supplies": ["pets", "pet shop", "حيوانات أليفة"],
  };

  const keywords = nicheKeywords[niche] || [niche.toLowerCase()];
  const queries: string[] = [];

  // Engine is already restricted to *.myshopify.com — no site: operator needed
  for (const kw of keywords.slice(0, 3)) {
    queries.push(`${kw} lebanon`);
    queries.push(`${kw} beirut`);
    queries.push(`lebanese ${kw}`);
  }

  return queries;
}

export async function searchGoogleForStores(
  query: string,
  apiKey: string,
  searchEngineId: string
): Promise<{ url: string; title: string; snippet: string }[]> {
  const url = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(query)}&num=10`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return [];
    const data = await res.json();
    if (data.error) return [];
    return (data.items || []).map((item: any) => ({
      url: item.link,
      title: item.title,
      snippet: item.snippet,
    }));
  } catch {
    return [];
  }
}

export async function searchSerperForStores(
  query: string,
  apiKey: string,
  gl: string = "lb",
  page: number = 1
): Promise<{ url: string; title: string; snippet: string }[]> {
  try {
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num: 10, gl, hl: "en", ...(page > 1 ? { page } : {}) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.organic || []).map((item: any) => ({
      url: item.link,
      title: item.title,
      snippet: item.snippet || "",
    }));
  } catch {
    return [];
  }
}

// Country-specific search config
const COUNTRY_SEARCH_CONFIG: Record<string, {
  city: string;           // primary city (less ambiguous than country name)
  altCity: string;        // secondary city
  arabicTerm: string;     // Arabic word for online store/shop
  domainTld: string;      // country TLD
  phonePrefix: string;    // country phone code signal
  localSignal: string;    // a unique local signal
}> = {
  "Lebanon": {
    city: "beirut",
    altCity: "jounieh",
    arabicTerm: "متجر لبناني",
    domainTld: ".lb",
    phonePrefix: "+961",
    localSignal: "lbp",
  },
  "UAE": { city: "dubai", altCity: "abudhabi", arabicTerm: "متجر اماراتي", domainTld: ".ae", phonePrefix: "+971", localSignal: "dirham" },
  "Saudi Arabia": { city: "riyadh", altCity: "jeddah", arabicTerm: "متجر سعودي", domainTld: ".sa", phonePrefix: "+966", localSignal: "sar" },
  "Egypt": { city: "cairo", altCity: "alexandria", arabicTerm: "متجر مصري", domainTld: ".eg", phonePrefix: "+20", localSignal: "egp" },
  "Jordan": { city: "amman", altCity: "zarqa", arabicTerm: "متجر اردني", domainTld: ".jo", phonePrefix: "+962", localSignal: "jod" },
};

const NICHE_KEYWORDS: Record<string, { en: string[]; ar: string[] }> = {
  "Fashion & Apparel":       { en: ["boutique", "clothing", "fashion wear"], ar: ["أزياء", "ملابس", "بوتيك"] },
  "Luxury Fashion":          { en: ["luxury fashion", "designer brand", "couture"], ar: ["ماركات فاخرة", "أزياء فاخرة"] },
  "Shoes & Footwear":        { en: ["shoes", "sneakers", "footwear"], ar: ["أحذية", "كوتشي"] },
  "Bags & Leather Goods":    { en: ["bags", "handbags", "leather goods"], ar: ["حقائب", "شنط"] },
  "Jewelry & Accessories":   { en: ["jewelry", "accessories", "gold jewelry", "jewelry store", "rings"], ar: ["مجوهرات", "اكسسوار", "ذهب", "خواتم"] },
  "Beauty & Cosmetics":      { en: ["makeup", "cosmetics", "beauty store"], ar: ["مكياج", "مستحضرات", "جمال"] },
  "Skincare":                { en: ["skincare", "serum", "face cream"], ar: ["عناية بالبشرة", "سيروم"] },
  "Food & Beverage":         { en: ["food", "gourmet", "online grocery"], ar: ["أكل", "طعام", "مأكولات"] },
  "Olive Oil & Gourmet Foods": { en: ["olive oil", "zaatar", "lebanese food"], ar: ["زيت زيتون", "زعتر", "أكل لبناني"] },
  "Coffee & Tea":            { en: ["coffee", "specialty coffee", "tea"], ar: ["قهوة", "شاي", "قهوة عربية"] },
  "Chocolate & Sweets":      { en: ["chocolate", "sweets", "patisserie"], ar: ["شوكولا", "حلويات", "معجنات"] },
  "Home & Garden":           { en: ["home decor", "interiors", "home accessories"], ar: ["ديكور", "منزل", "تصميم داخلي"] },
  "Perfumes & Fragrances":   { en: ["perfume", "oud", "fragrance"], ar: ["عطور", "عود", "بخور"] },
  "Sports & Outdoors":       { en: ["sports", "fitness", "gym equipment"], ar: ["رياضة", "معدات رياضية"] },
  "Padel & Tennis":          { en: ["padel", "tennis", "racket"], ar: ["بادل", "تنس"] },
  "Health & Wellness":       { en: ["supplements", "health products", "wellness"], ar: ["مكملات", "صحة", "فيتامينات"] },
  "Baby & Kids":             { en: ["baby products", "kids store", "children"], ar: ["أطفال", "بيبي", "متجر أطفال"] },
  "Pet Supplies":            { en: ["pet store", "pet supplies", "dog accessories"], ar: ["حيوانات أليفة", "متجر حيوانات"] },
  "Solar Equipment":         { en: ["solar panels", "solar energy", "inverter"], ar: ["طاقة شمسية", "ألواح شمسية"] },
};

export function buildSerperSearchQueries(niche: string, country: string): string[] {
  const cfg = COUNTRY_SEARCH_CONFIG[country] ?? COUNTRY_SEARCH_CONFIG["Lebanon"];
  const kwConfig = NICHE_KEYWORDS[niche];
  const enKw = kwConfig?.en ?? [niche.toLowerCase()];
  const arKw = kwConfig?.ar ?? [];

  const queries: string[] = [];

  // High precision: use city name (Beirut is unambiguous, Lebanon Missouri is not)
  queries.push(`"powered by shopify" ${enKw[0]} ${cfg.city}`);
  queries.push(`site:myshopify.com ${enKw[0]} ${cfg.city}`);

  // Arabic language queries (only Lebanese/Arab stores will have these)
  if (arKw.length > 0) {
    queries.push(`"powered by shopify" ${arKw[0]} ${cfg.city}`);
    queries.push(`متجر شوبيفاي ${arKw[0]} ${cfg.city}`);
  }

  // Country TLD search
  queries.push(`site:*${cfg.domainTld} ${enKw[0]} shopify`);

  // Delivery-context search (eliminates US "Lebanon" results)
  queries.push(`shopify ${enKw[0]} "delivery to ${cfg.city}" OR "ship to ${cfg.city}"`);

  // Secondary city
  if (enKw[1]) {
    queries.push(`"powered by shopify" ${enKw[1]} ${cfg.altCity}`);
  }

  return [...new Set(queries)]; // deduplicate
}

// Lebanese store verification — checks fetched HTML for local signals
export async function isLocalStore(url: string, country: string): Promise<boolean> {
  const cfg = COUNTRY_SEARCH_CONFIG[country] ?? COUNTRY_SEARCH_CONFIG["Lebanon"];

  // .lb domains are 100% Lebanese
  try {
    const hostname = new URL(url).hostname;
    if (hostname.endsWith(cfg.domainTld)) return true;
  } catch { /* skip */ }

  // Check homepage HTML for local signals
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      signal: AbortSignal.timeout(8000),
    });
    const html = (await res.text()).toLowerCase();

    const localSignals = [
      cfg.city,                    // "beirut"
      cfg.altCity,                 // "jounieh"
      cfg.phonePrefix,             // "+961"
      cfg.domainTld,               // ".lb"
      cfg.localSignal,             // "lbp"
      cfg.arabicTerm.toLowerCase(), // arabic text
      "cash on delivery",          // dominant in Lebanon
      "الدفع عند الاستلام",        // COD in Arabic
      "whatsapp",                  // heavily used by Lebanese stores
      "لبنان",                     // "Lebanon" in Arabic
      "بيروت",                     // "Beirut" in Arabic
    ];

    const matchCount = localSignals.filter((s) => html.includes(s)).length;
    return matchCount >= 1; // at least 1 local signal
  } catch {
    return false;
  }
}

export function extractStoreName(url: string, title: string): string {
  if (url.includes("myshopify.com")) {
    const match = url.match(/https?:\/\/([^.]+)\.myshopify\.com/);
    if (match) return formatStoreName(match[1]);
  }
  return cleanStoreName(title, url);
}

function formatStoreName(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const EXCLUDED_DOMAINS = [
  "shopify.com",
  "google.com",
  "youtube.com",
  "facebook.com",
  "instagram.com",
  "twitter.com",
  "reddit.com",
  "amazon.com",
  "wikipedia.org",
  "pinterest.com",
];

export function normalizeStoreUrl(url: string): string {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return u.origin;
  } catch {
    return url;
  }
}

export function isExcludedDomain(url: string): boolean {
  try {
    const hostname = new URL(url.startsWith("http") ? url : `https://${url}`).hostname;
    return EXCLUDED_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}
