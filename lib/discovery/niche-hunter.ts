/**
 * Niche Hunter — precision discovery by specific sub-niche.
 * Completely separate from the main discovery engine (search.ts).
 * Does NOT touch existing discovery logic.
 */

export interface SubNiche {
  label: string;
  // Explicit queries (Smart Hunt only). Phrases must be written ON the store.
  // Regular niches leave this empty and use `keywords` instead.
  queries?: string[];
  // English search keywords (first = primary). Queries are generated per country.
  keywords?: string[];
  // Arabic search keywords.
  arabic?: string[];
  // Words expected in the store's product titles/types/tags. Used to reject
  // stores that don't actually sell this niche.
  match?: string[];
  // After fetching the store, how many products should it have? null = no check
  productCountRange?: [number, number]; // [min, max] inclusive
  // If true, skip the locality (country) filter — useful for Smart Hunt
  skipLocalityCheck?: boolean;
}

export interface NicheHunterCategory {
  label: string;
  icon: string;
  // If true, locality filter is skipped for ALL sub-niches in this category
  globalSearch?: boolean;
  subNiches: SubNiche[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Country config
// ─────────────────────────────────────────────────────────────────────────────
export const COUNTRY_CONFIG: Record<string, {
  city: string;
  altCity: string;
  tld: string;
  phonePrefix: string;
}> = {
  "Lebanon":      { city: "beirut",      altCity: "jounieh",    tld: ".lb", phonePrefix: "+961" },
  "UAE":          { city: "dubai",        altCity: "abu dhabi",  tld: ".ae", phonePrefix: "+971" },
  "Saudi Arabia": { city: "riyadh",       altCity: "jeddah",     tld: ".sa", phonePrefix: "+966" },
  "Egypt":        { city: "cairo",        altCity: "alexandria", tld: ".eg", phonePrefix: "+20"  },
  "Jordan":       { city: "amman",        altCity: "zarqa",      tld: ".jo", phonePrefix: "+962" },
  "Kuwait":       { city: "kuwait city",  altCity: "salmiya",    tld: ".kw", phonePrefix: "+965" },
  "Qatar":        { city: "doha",         altCity: "lusail",     tld: ".qa", phonePrefix: "+974" },
};

function sn(label: string, keywords: string[], arabic: string[], match: string[]): SubNiche {
  return { label, keywords, arabic, match };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category & sub-niche definitions
// ─────────────────────────────────────────────────────────────────────────────
export const NICHE_HUNTER_CATEGORIES: NicheHunterCategory[] = [

  // ── SMART HUNT ─────────────────────────────────────────────────────────────
  {
    label: "🔥 Smart Hunt",
    icon: "🔥",
    subNiches: [
      {
        label: "1-Product Stores (1–3 products)",
        // Strategy: search for stores with very few nav items / collection pages.
        // Use Shopify's own /products.json to verify after fetch.
        queries: [
          `site:myshopify.com "add to cart" -"all products" -"shop all" -"collections"`,
          `site:myshopify.com inurl:products "one product" "add to cart"`,
          `"powered by shopify" "shop now" -collections -"all products" -"view all"`,
          `site:myshopify.com "buy now" "free shipping" -"all collections" -"shop all"`,
        ],
        productCountRange: [1, 4],
      },
      {
        label: "4–15 Product Stores (Small Catalogue)",
        queries: [
          `site:myshopify.com "add to cart" -"view all" -"all collections" "free shipping"`,
          `"powered by shopify" "shop now" "limited collection" -"all products"`,
          `site:myshopify.com "best seller" "new arrival" -"all products" -"shop all"`,
        ],
        productCountRange: [4, 15],
      },
      {
        label: "Viral / TikTok Products",
        queries: [
          `site:myshopify.com "as seen on tiktok" "add to cart"`,
          `site:myshopify.com "tiktok viral" "buy now"`,
          `"powered by shopify" "viral product" "free shipping" "add to cart"`,
          `site:myshopify.com "tiktok famous" OR "tiktok hit" "add to cart"`,
        ],
      },
      {
        label: "Problem-Solving Gadgets",
        queries: [
          `site:myshopify.com "innovative" "solve" "add to cart" "free shipping"`,
          `site:myshopify.com "smart gadget" "add to cart"`,
          `"powered by shopify" "life changing" OR "game changer" "buy now" gadget`,
          `site:myshopify.com "never struggle again" OR "solves the problem" "add to cart"`,
        ],
      },
      {
        label: "Dropshipping Stores",
        queries: [
          `site:myshopify.com "ships from" "add to cart" "free shipping worldwide"`,
          `site:myshopify.com "worldwide shipping" "30 day" "money back" "add to cart"`,
          `"powered by shopify" "ships within 7-15" OR "ships within 10-20" "add to cart"`,
          `site:myshopify.com "processing time" "3-5 business days" "add to cart"`,
        ],
      },
      {
        label: "Print-on-Demand Stores",
        queries: [
          `site:myshopify.com "custom print" OR "personalized" "add to cart" "made to order"`,
          `site:myshopify.com "print on demand" "add to cart"`,
          `"powered by shopify" "designed and printed" OR "custom made" "add to cart"`,
          `site:myshopify.com "upload your design" OR "your text here" "add to cart"`,
        ],
      },
      {
        label: "Subscription Box Stores",
        queries: [
          `site:myshopify.com "subscribe" "monthly box" "add to cart"`,
          `site:myshopify.com "subscription" "curated" "cancel anytime"`,
          `"powered by shopify" "subscribe and save" "monthly" "add to cart"`,
        ],
      },
      {
        label: "Wellness & Self-Care Trend",
        queries: [
          `site:myshopify.com "gua sha" OR "jade roller" OR "red light" "add to cart"`,
          `site:myshopify.com "self care" "routine" "add to cart" "free shipping"`,
          `"powered by shopify" "wellness ritual" OR "morning routine" "shop now"`,
          `site:myshopify.com "holistic" "wellness" "add to cart" -supplements`,
        ],
      },
      {
        label: "Eco / Sustainable Products",
        queries: [
          `site:myshopify.com "eco friendly" "sustainable" "add to cart"`,
          `site:myshopify.com "zero waste" "reusable" "shop now"`,
          `"powered by shopify" "plastic free" OR "biodegradable" "add to cart"`,
          `site:myshopify.com "carbon neutral" OR "eco conscious" "buy now"`,
        ],
      },
      {
        label: "Recently Launched / New Stores",
        queries: [
          `site:myshopify.com "we just launched" OR "we are live" "shop now"`,
          `site:myshopify.com "introducing" "new brand" "add to cart" 2025`,
          `"powered by shopify" "finally here" OR "just dropped" "buy now" 2025`,
          `site:myshopify.com "founding member" OR "early access" "shop now"`,
        ],
      },
    ],
  },

  // ── Regular categories: keyword-driven. Queries are generated per country in
  // buildNicheHunterQueries(); `keywords` also drive the relevance check. ──────
  {
    label: "Fashion & Clothing",
    icon: "👗",
    subNiches: [
      sn("Women's Boutique", ["women's clothing", "dresses", "boutique"], ["ملابس نسائية", "فساتين", "بوتيك"], ["dress", "dresses", "women", "blouse", "skirt", "boutique", "ladies"]),
      sn("Men's Streetwear", ["streetwear", "men's clothing", "hoodies"], ["ملابس رجالية", "ستريت وير"], ["streetwear", "hoodie", "men", "t-shirt", "tee", "jogger", "urban"]),
      sn("Modest Fashion / Abayas", ["abaya", "modest fashion", "hijab"], ["عباية", "عبايات", "حجاب"], ["abaya", "hijab", "modest", "kaftan", "jilbab", "scarf", "عباي"]),
      sn("Kids & Baby Clothing", ["kids clothing", "baby clothes"], ["ملابس أطفال", "ملابس بيبي"], ["kids", "baby", "toddler", "onesie", "children", "girls", "boys"]),
      sn("Activewear / Gym Wear", ["activewear", "gym wear", "leggings"], ["ملابس رياضية"], ["activewear", "legging", "gym", "sports bra", "workout", "training"]),
    ],
  },
  {
    label: "Shoes & Bags",
    icon: "👜",
    subNiches: [
      sn("Women's Shoes", ["women's shoes", "heels", "sandals"], ["أحذية نسائية", "كعب عالي"], ["heel", "sandal", "flat", "pump", "shoe", "boots"]),
      sn("Sneakers", ["sneakers"], ["سنيكرز", "كوتشي"], ["sneaker", "trainer", "kicks", "jordan", "runner"]),
      sn("Handmade / Luxury Bags", ["handbags", "luxury bags", "clutch"], ["حقائب", "شنط نسائية"], ["bag", "handbag", "clutch", "tote", "purse", "crossbody"]),
      sn("Backpacks & Travel Bags", ["backpack", "travel bag", "luggage"], ["حقائب ظهر", "حقائب سفر"], ["backpack", "luggage", "duffel", "suitcase", "travel", "laptop bag"]),
    ],
  },
  {
    label: "Jewelry & Accessories",
    icon: "💍",
    subNiches: [
      sn("Gold & Fine Jewelry", ["gold jewelry", "fine jewelry", "diamond"], ["مجوهرات ذهب", "ذهب"], ["gold", "18k", "14k", "diamond", "fine jewelry", "ring", "necklace"]),
      sn("Fashion / Costume Jewelry", ["fashion jewelry", "accessories", "earrings"], ["اكسسوارات", "أقراط"], ["earring", "necklace", "bracelet", "ring", "accessor", "jewel"]),
      sn("Handmade / Artisan Jewelry", ["handmade jewelry", "handcrafted jewelry"], ["مجوهرات يدوية"], ["handmade", "handcrafted", "artisan", "jewel", "bracelet", "ring"]),
      sn("Watches", ["watches", "wrist watch"], ["ساعات"], ["watch", "chronograph", "strap", "timepiece"]),
    ],
  },
  {
    label: "Beauty & Skincare",
    icon: "💄",
    subNiches: [
      sn("Makeup Store", ["makeup", "cosmetics", "lipstick"], ["مكياج", "مستحضرات تجميل"], ["makeup", "lipstick", "foundation", "mascara", "eyeshadow", "concealer", "blush"]),
      sn("Skincare", ["skincare", "serum", "moisturizer"], ["عناية بالبشرة", "سيروم"], ["serum", "moisturi", "cleanser", "sunscreen", "skincare", "toner", "face"]),
      sn("Hair Care", ["hair care", "hair oil", "shampoo"], ["عناية بالشعر", "زيت شعر"], ["shampoo", "conditioner", "hair oil", "hair mask", "hair"]),
      sn("Perfumes & Oud", ["perfume", "oud", "fragrance"], ["عطور", "عود"], ["perfume", "oud", "fragrance", "eau de", "attar", "cologne", "bakhoor", "عطر"]),
      sn("Natural / Organic Beauty", ["natural skincare", "organic beauty"], ["عناية طبيعية"], ["natural", "organic", "clean", "vegan", "handmade soap", "herbal"]),
    ],
  },
  {
    label: "Food & Beverage",
    icon: "☕",
    subNiches: [
      sn("Specialty Coffee", ["specialty coffee", "coffee beans", "roastery"], ["قهوة مختصة", "محمصة"], ["coffee", "espresso", "beans", "roast", "قهوة"]),
      sn("Chocolate & Sweets", ["chocolate", "sweets", "desserts"], ["شوكولا", "حلويات"], ["chocolate", "sweets", "candy", "praline", "dessert", "baklava", "شوكولا", "حلويات"]),
      sn("Gourmet / Lebanese Food", ["lebanese food", "olive oil", "zaatar"], ["أكل لبناني", "زيت زيتون", "زعتر"], ["olive oil", "zaatar", "za'atar", "tahini", "molasses", "jam", "honey", "pickles", "mouneh"]),
      sn("Health Food & Snacks", ["healthy snacks", "protein snacks", "organic food"], ["أكل صحي"], ["healthy", "snack", "protein", "keto", "granola", "nuts", "organic"]),
    ],
  },
  {
    label: "Electronics & Tech",
    icon: "🖥️",
    subNiches: [
      sn("Gaming Gear", ["gaming", "gaming accessories"], ["ألعاب فيديو", "قيمنق"], ["gaming", "headset", "controller", "keyboard", "mouse", "playstation", "xbox"]),
      sn("Phone Accessories", ["phone cases", "phone accessories", "chargers"], ["اكسسوارات موبايل", "كفرات"], ["phone case", "iphone", "charger", "cable", "screen protector", "airpods"]),
      sn("Smart Home Devices", ["smart home", "smart plug"], ["منزل ذكي"], ["smart home", "smart plug", "smart light", "camera", "sensor", "alexa"]),
      sn("Audio & Headphones", ["headphones", "earbuds", "speakers"], ["سماعات"], ["headphone", "earbuds", "speaker", "earphone", "audio", "bluetooth"]),
    ],
  },
  {
    label: "Home & Living",
    icon: "🏠",
    subNiches: [
      sn("Home Decor", ["home decor", "wall art", "vases"], ["ديكور منزلي", "ديكور"], ["decor", "vase", "mirror", "cushion", "rug", "wall art", "lamp"]),
      sn("Candles & Aromatherapy", ["scented candles", "soy candles", "diffuser"], ["شموع", "شموع عطرية"], ["candle", "diffuser", "wax", "incense", "aroma", "شموع"]),
      sn("Plants & Garden", ["indoor plants", "plants", "garden"], ["نباتات", "نباتات زينة"], ["plant", "pot", "succulent", "garden", "seeds", "flower"]),
    ],
  },
  {
    label: "Sports & Fitness",
    icon: "🏋️",
    subNiches: [
      sn("Gym Equipment", ["gym equipment", "dumbbells", "home gym"], ["معدات رياضية", "أوزان"], ["dumbbell", "barbell", "kettlebell", "bench", "treadmill", "resistance band", "gym"]),
      sn("Supplements & Protein", ["protein powder", "supplements"], ["بروتين", "مكملات غذائية"], ["protein", "whey", "creatine", "pre-workout", "bcaa", "supplement", "vitamin"]),
      sn("Padel & Tennis", ["padel", "padel rackets", "tennis"], ["بادل", "مضرب"], ["padel", "racket", "racquet", "tennis", "squash", "grip"]),
    ],
  },
  {
    label: "Kids & Baby",
    icon: "🧸",
    subNiches: [
      sn("Toys & Games", ["toys", "educational toys", "board games"], ["ألعاب أطفال"], ["toy", "puzzle", "lego", "board game", "doll", "educational"]),
      sn("Baby Products", ["baby products", "newborn", "baby care"], ["مستلزمات أطفال", "بيبي"], ["baby", "newborn", "stroller", "diaper", "bottle", "crib", "nursery"]),
    ],
  },
  {
    label: "Art & Handmade",
    icon: "🎨",
    subNiches: [
      sn("Art Prints & Posters", ["art prints", "posters", "wall art"], ["لوحات فنية", "بوسترات"], ["print", "poster", "canvas", "artwork", "frame", "illustration"]),
      sn("Handmade Crafts", ["handmade", "crafts", "artisan"], ["منتجات يدوية", "حرف يدوية"], ["handmade", "handcrafted", "craft", "artisan", "ceramic", "pottery", "crochet"]),
      sn("Personalized & Custom Gifts", ["personalized gifts", "custom gifts", "engraved"], ["هدايا مخصصة", "هدايا"], ["personalized", "custom", "engraved", "gift", "monogram", "name"]),
    ],
  },
  {
    label: "Solar & Energy",
    icon: "☀️",
    subNiches: [
      sn("Solar Panels & Equipment", ["solar panels", "inverter", "solar energy"], ["طاقة شمسية", "ألواح شمسية"], ["solar", "inverter", "panel", "battery", "mppt", "lithium"]),
      sn("Generators & Power Backup", ["generator", "UPS", "power backup"], ["مولد كهرباء", "مولدات"], ["generator", "ups", "power station", "backup", "battery", "inverter"]),
    ],
  },
  {
    label: "Pets",
    icon: "🐾",
    subNiches: [
      sn("Dog Accessories", ["dog accessories", "dog collar", "dog treats"], ["مستلزمات كلاب"], ["dog", "puppy", "leash", "collar", "treats", "harness"]),
      sn("Cat Products", ["cat products", "cat litter", "cat toys"], ["مستلزمات قطط"], ["cat", "kitten", "litter", "scratcher", "feline"]),
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Query builder
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build search queries for a sub-niche.
 * - Smart Hunt (explicit `queries`, no country): used as-is.
 * - Regular niches: generated from keywords. Deliberately NOT limited to
 *   myshopify.com (most local stores run on custom domains) and always anchored
 *   with hard country signals (country name, city, phone prefix, TLD).
 */
export function buildNicheHunterQueries(
  subNiche: SubNiche,
  country: string,
  categoryGlobal?: boolean,
): string[] {
  const cfg = COUNTRY_CONFIG[country] ?? COUNTRY_CONFIG["Lebanon"];
  const skipCity = subNiche.skipLocalityCheck || categoryGlobal;

  // Catalogue-size niches: Google can't search by product count, so collect a wide pool
  // of local Shopify stores; the route then filters the pool by /products.json count.
  if (subNiche.productCountRange) return buildLocalPoolQueries(country);

  if (skipCity) {
    return [...new Set((subNiche.queries ?? []).map((q) => q.replace(/\s*CITY/g, "").trim()))];
  }

  // Smart Hunt (explicit queries): drop the myshopify.com restriction (local stores use
  // custom domains) and anchor each query to the country so results are local.
  if (!subNiche.keywords?.length) {
    const cc0 = cfg.tld.replace(".", "");
    const base = (subNiche.queries ?? []).map((q) =>
      q.replace(/site:myshopify\.com\s*/g, "").replace(/\s*CITY/g, "").trim(),
    );
    const out: string[] = [];
    base.forEach((q, i) => {
      out.push(`${q} "${country}"`);
      if (i < 2) out.push(`${q} "${cfg.phonePrefix}"`);
    });
    if (base[0]) out.push(`site:${cc0} ${base[0]}`);
    return [...new Set(out)];
  }

  const [en1, en2] = subNiche.keywords;
  const ar1 = subNiche.arabic?.[0];
  const cc = cfg.tld.replace(".", "");
  const queries: string[] = [
    `"${en1}" "${country}" "powered by shopify"`,
    `"${en1}" "${cfg.phonePrefix}" "add to cart"`,
    `"${en1}" ${cfg.city} "powered by shopify" "add to cart"`,
    `site:${cc} "${en1}" "add to cart"`,
    `"${en1}" "delivery in ${country}" OR "delivery to ${cfg.city}" shopify`,
  ];
  if (en2) queries.push(`"${en2}" "${country}" shopify "add to cart"`);
  if (en2) queries.push(`"${en2}" ${cfg.altCity} OR ${cfg.city} "powered by shopify"`);
  if (ar1) {
    queries.push(`${ar1} ${country === "Lebanon" ? "لبنان" : cfg.city} "powered by shopify"`);
    queries.push(`${ar1} "${cfg.phonePrefix}" shopify`);
  }
  return [...new Set(queries)];
}

/**
 * Strict country check for Niche Hunter. Unlike search.ts#isLocalStore, generic
 * signals (WhatsApp, cash on delivery) do NOT count — every dropshipper has those.
 * Requires a hard signal: country TLD, phone prefix, country/city name, or local
 * currency, in the homepage or contact page.
 */
const COUNTRY_HARD_SIGNALS: Record<string, string[]> = {
  "Lebanon": ["+961", "00961", "lebanon", "لبنان", "beirut", "بيروت", "jounieh", "jbeil", "byblos", "tripoli, lebanon", "saida", "sidon", "zahle", "antelias", "achrafieh", "hamra", "dbayeh", "kaslik", "jdeideh", "baabda", "metn", "verdun"],
  "UAE": ["+971", "uae", "united arab emirates", "dubai", "abu dhabi", "sharjah", "الإمارات"],
  "Saudi Arabia": ["+966", "saudi", "riyadh", "jeddah", "dammam", "السعودية"],
  "Egypt": ["+20 ", "egypt", "cairo", "alexandria", "مصر"],
  "Jordan": ["+962", "jordan", "amman", "zarqa", "الأردن"],
  "Kuwait": ["+965", "kuwait", "salmiya", "الكويت"],
  "Qatar": ["+974", "qatar", "doha", "lusail", "قطر"],
};

// "Lebanon, OH" etc. must not count as Lebanon
const US_LEBANON = /lebanon,?\s*(oh|pa|tn|nh|mo|or|ct|in|va|ky|il|nj|me)\b/i;

export async function isStrictlyLocalStore(url: string, country: string): Promise<boolean> {
  const cfg = COUNTRY_CONFIG[country] ?? COUNTRY_CONFIG["Lebanon"];
  try {
    if (new URL(url).hostname.endsWith(cfg.tld)) return true;
  } catch { /* fall through */ }

  const signals = COUNTRY_HARD_SIGNALS[country] ?? COUNTRY_HARD_SIGNALS["Lebanon"];
  const base = url.replace(/\/$/, "");
  for (const path of ["", "/pages/contact", "/pages/contact-us"]) {
    try {
      const res = await fetch(base + path, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      const html = (await res.text()).toLowerCase();
      // Visible text only. Shopify injects the visitor's geo-currency and a list of
      // every country (localization selector) into every store, so strip all that.
      const text = html
        .replace(/<(script|style|noscript|template)[\s\S]*?<\/>/g, " ")
        .replace(/<form[^>]*(localization|currency|country)[\s\S]*?<\/form>/g, " ")
        .replace(/<option[^>]*>[^<]*<\/option>/g, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/[a-z'’ ]{3,30}\s*\([a-z$€£]{1,4}\s?[^)]{0,6}\)/g, " ") // "Lebanon (LBP ل.ل)"
        .replace(US_LEBANON, " ");
      // Long country lists = a selector, so a bare country-name mention proves nothing
      const otherCountries = ["france", "germany", "italy", "spain", "japan", "canada", "australia", "brazil", "india"]
        .filter((c) => text.includes(c)).length;
      const usable = otherCountries >= 4
        ? signals.filter((s) => /^[+0]/.test(s) || ["beirut", "بيروت"].includes(s) || s.length > 8)
        : signals;
      if (usable.some((s) => text.includes(s))) return true;
    } catch { /* try next */ }
  }
  return false;
}

/** Lowercased store text used to check the store really sells this sub-niche. */
export function isRelevantToSubNiche(subNiche: SubNiche, storeText: string): boolean {
  const terms = subNiche.match;
  if (!terms?.length) return true;
  const text = storeText.toLowerCase();
  const hits = terms.filter((t) => text.includes(t.toLowerCase())).length;
  return hits >= 2 || (hits >= 1 && terms.length <= 3);
}

export interface StoreSnapshot {
  productCount: number | null;
  /** product titles + types + tags (from /products.json) */
  catalogText: string;
}

/**
 * Fetch /products.json once: product count + catalogue text for relevance checks.
 */
export async function getStoreSnapshot(storeUrl: string): Promise<StoreSnapshot> {
  try {
    const base = storeUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/products.json?limit=250`, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { productCount: null, catalogText: "" };
    const data = await res.json();
    if (!Array.isArray(data.products)) return { productCount: null, catalogText: "" };
    const catalogText = data.products
      .slice(0, 80)
      .map((p: { title?: string; product_type?: string; tags?: string[] | string; vendor?: string }) =>
        [p.title, p.product_type, Array.isArray(p.tags) ? p.tags.join(" ") : p.tags, p.vendor].join(" "),
      )
      .join(" ");
    return { productCount: data.products.length, catalogText };
  } catch {
    return { productCount: null, catalogText: "" };
  }
}

export async function getStoreProductCount(storeUrl: string): Promise<number | null> {
  return (await getStoreSnapshot(storeUrl)).productCount;
}

/**
 * Find a SubNiche and its parent category by labels.
 */
export function findSubNiche(
  categoryLabel: string,
  subNicheLabel: string,
): { subNiche: SubNiche; category: NicheHunterCategory } | null {
  const category = NICHE_HUNTER_CATEGORIES.find((c) => c.label === categoryLabel);
  if (!category) return null;
  const subNiche = category.subNiches.find((s) => s.label === subNicheLabel);
  if (!subNiche) return null;
  return { subNiche, category };
}

/** Broad queries that surface local Shopify stores regardless of what they sell. */
export function buildLocalPoolQueries(country: string): string[] {
  const cfg = COUNTRY_CONFIG[country] ?? COUNTRY_CONFIG["Lebanon"];
  const cc = cfg.tld.replace(".", "");
  const q = [
    `"powered by shopify" "${cfg.phonePrefix}" "add to cart"`,
    `"powered by shopify" "${country}" "add to cart"`,
    `"powered by shopify" ${cfg.city} "shop now"`,
    `site:${cc} "powered by shopify"`,
    `"delivery in ${country}" "add to cart" shopify`,
    `"cash on delivery" ${country} "add to cart" "powered by shopify"`,
    `"order on whatsapp" ${cfg.city} "add to cart" shopify`,
    `"new brand" OR "our story" ${country} "add to cart" "powered by shopify"`,
    `"free delivery" ${cfg.city} "buy now" "powered by shopify"`,
    `"${cfg.phonePrefix}" "buy now" shopify -marketplace`,
    `"الدفع عند الاستلام" ${country === "Lebanon" ? "لبنان" : cfg.city} "powered by shopify"`,
    `"توصيل" ${country === "Lebanon" ? "لبنان" : cfg.city} "أضف إلى السلة" shopify`,
  ];
  return [...new Set(q)];
}
