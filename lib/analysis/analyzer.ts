import { Finding, Recommendation, Opportunity } from "@/types";

// ─── Raw Data Shape ────────────────────────────────────────────────────────────

export interface RawStoreData {
  url: string;
  html: string;            // homepage
  productPageHtml: string; // first real product page
  collectionPageHtml: string;
  title: string;
  metaDescription: string;
  hasSSL: boolean;
  loadTimeSeconds: number;
  imageCount: number;
  productCount: number;
  detectedApps: string[];

  // ── Homepage ──────────────────────────────────────────────────────────────
  hasAnnouncementBar: boolean;    // "free shipping on orders over", promo bar
  hasFreeShippingBar: boolean;    // free shipping threshold banner
  hasStickyHeader: boolean;
  hasHeroCTA: boolean;            // hero section button/link
  hasHeroVideo: boolean;
  hasFeaturedProducts: boolean;
  hasFeaturedCollections: boolean;
  hasInstagramFeed: boolean;
  hasTestimonialsSection: boolean;
  hasBrandStory: boolean;         // "our story", about section on homepage

  // ── Navigation & UX ──────────────────────────────────────────────────────
  hasMobileMenu: boolean;
  hasSearchBar: boolean;
  hasSearchAutocomplete: boolean; // predictive search
  hasBreadcrumbs: boolean;
  hasMegaMenu: boolean;
  hasLanguageSwitcher: boolean;
  hasCurrencySwitcher: boolean;
  hasBackToTop: boolean;

  // ── Product Page CRO ─────────────────────────────────────────────────────
  hasProductReviews: boolean;
  hasStockCounter: boolean;       // "only X left in stock"
  hasCountdownTimer: boolean;
  hasProductVideo: boolean;
  hasStickyATC: boolean;          // sticky add-to-cart bar
  hasSizeGuide: boolean;
  hasPaymentIcons: boolean;       // visa, mastercard, etc. under ATC
  hasShippingInfo: boolean;       // shipping details on product page
  hasReturnPolicyOnPage: boolean; // return/refund info on product page
  hasProductBundles: boolean;
  hasRecentlyViewed: boolean;
  hasProductUpsells: boolean;     // "you may also like", "customers also bought"
  hasVariantSwatches: boolean;    // color swatches vs dropdowns

  // ── Trust & Social Proof ─────────────────────────────────────────────────
  hasReviews: boolean;
  hasTrustBadges: boolean;
  hasReturnPolicy: boolean;
  hasSecureCheckoutBadge: boolean;
  hasMoneyBackGuarantee: boolean;
  hasPressFeatured: boolean;      // "as seen in", press logos
  hasSocialProofCounter: boolean; // "X people are viewing this"
  hasUGC: boolean;                // user-generated content / photo reviews

  // ── Email & Retention Marketing ──────────────────────────────────────────
  hasEmailCapture: boolean;
  hasExitIntent: boolean;
  hasWelcomeDiscount: boolean;    // "get 10% off" popup
  hasSMSCapture: boolean;
  hasPushNotifications: boolean;
  hasLoyaltyProgram: boolean;
  hasWishlist: boolean;
  hasAbandonedCartRecovery: boolean;

  // ── Urgency & Scarcity ───────────────────────────────────────────────────
  hasUrgency: boolean;
  hasLimitedTimeOffer: boolean;   // sale banners with end dates
  hasFlashSale: boolean;
  hasLowStockWarning: boolean;    // low stock / selling fast

  // ── Revenue Maximization ─────────────────────────────────────────────────
  hasUpsells: boolean;
  hasCrossSells: boolean;
  hasOrderBumps: boolean;         // add-on before checkout
  hasGiftWrapping: boolean;
  hasSubscription: boolean;       // subscribe & save
  hasGiftCards: boolean;
  hasCompareAtPrice: boolean;     // compare-at / strikethrough pricing

  // ── Cart & Checkout ──────────────────────────────────────────────────────
  hasCartDrawer: boolean;         // slide-out cart vs /cart page
  hasCartUpsell: boolean;         // upsell inside cart
  hasFreeShippingProgressBar: boolean; // "spend $X more for free shipping"
  hasExpressCheckout: boolean;    // Shop Pay, Apple Pay, Google Pay buttons
  hasMultiplePaymentMethods: boolean;
  hasCashOnDelivery: boolean;
  hasInstallmentPayments: boolean; // Afterpay, Klarna, Tabby

  // ── Technical & SEO ──────────────────────────────────────────────────────
  hasBlog: boolean;
  hasLiveChat: boolean;
  hasOGTags: boolean;
  hasSchemaMarkup: boolean;       // JSON-LD structured data
  hasCanonicalTags: boolean;
  hasWebPImages: boolean;
  hasLazyLoading: boolean;
  hasCookieConsent: boolean;
  hasGTM: boolean;                // Google Tag Manager
  hasFacebookPixel: boolean;
  hasTikTokPixel: boolean;
  hasGoogleAnalytics: boolean;
}

// ─── Shopify Apps Detection ────────────────────────────────────────────────────

const SHOPIFY_APPS: Record<string, string> = {
  // Email Marketing
  "klaviyo": "Klaviyo",
  "mailchimp": "Mailchimp",
  "omnisend": "Omnisend",
  "drip": "Drip",
  "cm commerce": "CM Commerce",
  "sendinblue": "Sendinblue",
  // Popups & Email Capture
  "privy": "Privy",
  "justuno": "Justuno",
  "wheelio": "Wheelio",
  "sumo": "Sumo",
  "optinmonster": "OptinMonster",
  "sleeknote": "Sleeknote",
  "popupsmart": "Popupsmart",
  // Analytics & Heatmaps
  "hotjar": "Hotjar",
  "lucky orange": "Lucky Orange",
  "microsoft clarity": "Microsoft Clarity",
  "heap": "Heap Analytics",
  "fullstory": "FullStory",
  "gtm": "Google Tag Manager",
  "googletagmanager": "Google Tag Manager",
  // Live Chat & Support
  "tidio": "Tidio",
  "gorgias": "Gorgias",
  "zendesk": "Zendesk",
  "intercom": "Intercom",
  "freshchat": "Freshchat",
  "livechat": "LiveChat",
  "re:amaze": "Re:amaze",
  // Reviews
  "judge.me": "Judge.me",
  "yotpo": "Yotpo",
  "stamped": "Stamped.io",
  "loox": "Loox",
  "okendo": "Okendo",
  "rivyo": "Rivyo",
  "ali reviews": "Ali Reviews",
  // Loyalty & Retention
  "smile.io": "Smile.io",
  "loyalty lion": "LoyaltyLion",
  "growave": "Growave",
  "yith": "YITH",
  "bon loyalty": "BON Loyalty",
  // Upsell & Cross-sell
  "recharge.com": "ReCharge",
  "rechargepayments": "ReCharge",
  "reconvert": "ReConvert",
  "frequently bought": "Frequently Bought Together",
  "product bundles": "Product Bundles",
  "zipify": "Zipify",
  "carthook": "CartHook",
  "honeycomb": "Honeycomb Upsell",
  // Payments & BNPL
  "afterpay": "Afterpay",
  "klarna": "Klarna",
  "sezzle": "Sezzle",
  "paypal": "PayPal",
  "shop pay": "Shop Pay",
  "apple pay": "Apple Pay",
  "google pay": "Google Pay",
  "tabby": "Tabby",
  "tamara": "Tamara",
  "cashew": "Cashew",
  // SEO
  "searchpie": "SearchPie SEO",
  "plug in seo": "Plug In SEO",
  "smart seo": "Smart SEO",
  "avada seo": "Avada SEO",
  // Tracking
  "facebook pixel": "Facebook Pixel",
  "tiktok pixel": "TikTok Pixel",
  "google analytics": "Google Analytics",
  "ga4": "Google Analytics 4",
  // Misc CRO
  "back in stock": "Back In Stock",
  "preorder": "Pre-Order",
  "wisepops": "Wisepops",
  "spin-a-sale": "Spin-a-Sale",
  "candy rack": "Candy Rack",
  "boldcommerce": "Bold Commerce",
  "bold-commerce": "Bold Commerce",
};

// ─── Multi-Page Fetcher ────────────────────────────────────────────────────────

async function fetchPage(url: string, timeoutMs = 12000): Promise<{ html: string; loadMs: number }> {
  try {
    const start = Date.now();
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const html = await res.text();
    return { html, loadMs: Date.now() - start };
  } catch {
    return { html: "", loadMs: 0 };
  }
}

async function getProductInfo(storeUrl: string): Promise<{ productUrls: string[]; productCount: number }> {
  try {
    // Shopify answers 429 "local_rate_limited" when it sees many requests: wait and retry once
    let res = await fetch(`${storeUrl}/products.json?limit=250`, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 2500));
      res = await fetch(`${storeUrl}/products.json?limit=250`, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(10000),
      });
    }
    if (!res.ok) return { productUrls: [], productCount: 0 };
    const data = await res.json();
    const products: any[] = data.products ?? [];
    const count = products.length;

    // Pick 3 products spread across the catalog for better coverage:
    // first (newest/featured), middle, and one near end
    const indices = [0, Math.floor(count / 2), Math.max(0, count - 1)].filter((v, i, a) => a.indexOf(v) === i);
    const productUrls = indices
      .map((i) => products[i]?.handle)
      .filter(Boolean)
      .map((h: string) => `${storeUrl}/products/${h}`);

    return { productUrls, productCount: count };
  } catch {
    return { productUrls: [], productCount: 0 };
  }
}

async function checkSitemap(storeUrl: string): Promise<{ hasBlog: boolean; hasPages: boolean; pageUrls: string[] }> {
  try {
    const res = await fetch(`${storeUrl}/sitemap.xml`, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { hasBlog: false, hasPages: false, pageUrls: [] };
    const xml = await res.text();
    const hasBlog = xml.includes("/blogs/") || xml.includes("/articles/");
    const hasPages = xml.includes("/pages/");
    // Extract up to 5 page URLs for extra scanning
    const pageMatches = [...xml.matchAll(/<loc>([^<]+\/pages\/[^<]+)<\/loc>/g)];
    const pageUrls = pageMatches.slice(0, 5).map((m) => m[1]);
    return { hasBlog, hasPages, pageUrls };
  } catch {
    return { hasBlog: false, hasPages: false, pageUrls: [] };
  }
}

async function getFirstCollectionUrl(storeUrl: string): Promise<string | null> {
  try {
    const res = await fetch(`${storeUrl}/collections.json?limit=3`, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const handle = data.collections?.[0]?.handle;
    return handle ? `${storeUrl}/collections/${handle}` : null;
  } catch {
    return null;
  }
}

// ─── Signal Detection Helpers ─────────────────────────────────────────────────

function sig(html: string, ...patterns: string[]): boolean {
  const h = html.toLowerCase();
  return patterns.some((p) => h.includes(p.toLowerCase()));
}

function sigAll(html: string, ...patterns: string[]): boolean {
  const h = html.toLowerCase();
  return patterns.every((p) => h.includes(p.toLowerCase()));
}

// ─── Main Fetch & Analyze ─────────────────────────────────────────────────────

// Extract app names from <script src="..."> URLs — more reliable than text search
function detectAppsFromScripts(html: string): string[] {
  const detected: string[] = [];
  const scriptSrcs = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1].toLowerCase());

  const SCRIPT_PATTERNS: [RegExp, string][] = [
    [/klaviyo/,          "Klaviyo"],
    [/omnisend/,         "Omnisend"],
    [/judge\.me/,        "Judge.me"],
    [/yotpo/,            "Yotpo"],
    [/loox/,             "Loox"],
    [/stamped/,          "Stamped.io"],
    [/okendo/,           "Okendo"],
    [/tidio/,            "Tidio"],
    [/gorgias/,          "Gorgias"],
    [/crisp\.chat/,      "Crisp Chat"],
    [/tawk\.to/,         "Tawk.to"],
    [/intercom/,         "Intercom"],
    [/hotjar/,           "Hotjar"],
    [/luckyorange/,      "Lucky Orange"],
    [/clarity\.ms/,      "Microsoft Clarity"],
    [/googletagmanager/, "Google Tag Manager"],
    [/google-analytics/, "Google Analytics"],
    [/analytics\.tiktok/, "TikTok Pixel"],
    [/connect\.facebook\.net/, "Facebook Pixel"],
    [/afterpay/,         "Afterpay"],
    [/klarna/,           "Klarna"],
    [/tabby/,            "Tabby"],
    [/tamara/,           "Tamara"],
    [/recharge/,         "ReCharge"],
    [/privy/,            "Privy"],
    [/smile\.io/,        "Smile.io"],
    [/growave/,          "Growave"],
    [/reconvert/,        "ReConvert"],
    [/pushowl/,          "PushOwl"],
    [/zipify/,           "Zipify"],
  ];

  for (const src of scriptSrcs) {
    for (const [pattern, name] of SCRIPT_PATTERNS) {
      if (pattern.test(src)) {
        detected.push(name);
        break;
      }
    }
  }
  return detected;
}

export async function fetchStoreData(url: string): Promise<RawStoreData> {
  const base = url.startsWith("http") ? url.replace(/\/$/, "") : `https://${url}`;

  // Parallel fetch: homepage + product info + collection URL + sitemap
  const [homepageResult, productInfo, collectionUrl, sitemapInfo] = await Promise.all([
    fetchPage(base),
    getProductInfo(base),
    getFirstCollectionUrl(base),
    checkSitemap(base),
  ]);

  // Fetch up to 3 product pages + collection page + up to 2 extra /pages/ in parallel
  const productFetches = productInfo.productUrls.map((u) => fetchPage(u));
  const extraPageFetches = sitemapInfo.pageUrls.slice(0, 2).map((u) => fetchPage(u));

  const [collectionResult, ...allPageResults] = await Promise.all([
    collectionUrl ? fetchPage(collectionUrl) : Promise.resolve({ html: "", loadMs: 0 }),
    ...productFetches,
    ...extraPageFetches,
  ]);

  const productResults = allPageResults.slice(0, productInfo.productUrls.length);
  const extraPageResults = allPageResults.slice(productInfo.productUrls.length);

  const homeHtml = homepageResult.html;
  // Combine all product page HTML for richer signal detection
  let prodHtml = productResults.map((r) => r.html).join("\n");
  const collHtml = collectionResult.html;

  // products.json blocked or rate limited: find product pages from links on the homepage/collection,
  // so product-page checks (reviews, shipping info, sticky cart...) are not silently skipped
  if (prodHtml.length < 3000) {
    const linkSource = homeHtml + collHtml;
    const handles = [
      ...new Set(
        [...linkSource.matchAll(/href=["'](?:https?:\/\/[^"'\/]+)?\/products\/([a-z0-9][a-z0-9_%-]*)/gi)].map((m) => m[1]),
      ),
    ].slice(0, 3);
    if (handles.length) {
      const fallback = await Promise.all(handles.map((h) => fetchPage(`${base}/products/${h}`, 15000)));
      prodHtml = fallback.map((r) => r.html).join("\n");
    }
  }
  const pagesHtml = extraPageResults.map((r) => r.html).join("\n");
  const allHtml = homeHtml + prodHtml + collHtml + pagesHtml;
  const loadTimeSeconds = homepageResult.loadMs / 1000;

  // ── Meta ──────────────────────────────────────────────────────────────────
  const titleMatch = homeHtml.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch?.[1]?.trim() ?? "";
  const metaMatch = homeHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)
    ?? homeHtml.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  const metaDescription = metaMatch?.[1]?.trim() ?? "";

  const imgMatches = homeHtml.match(/<img/gi) ?? [];
  const imageCount = imgMatches.length;
  const hasSSL = base.startsWith("https");

  // ── App Detection — two passes for maximum accuracy ──────────────────────
  let detectedApps: string[] = [];
  const allLower = allHtml.toLowerCase();
  // Pass 1: text-based keyword search
  for (const [key, value] of Object.entries(SHOPIFY_APPS)) {
    if (allLower.includes(key)) detectedApps.push(value);
  }
  // Pass 2: script src URL pattern matching (catches async-loaded apps)
  detectedApps.push(...detectAppsFromScripts(allHtml));
  detectedApps = [...new Set(detectedApps)];

  // ── Product Count (from /products.json — accurate) ───────────────────────
  const productCount = productInfo.productCount;

  // ═════════════════════════════════════════════════════════════════════════
  // SIGNAL DETECTION
  // ═════════════════════════════════════════════════════════════════════════

  // Homepage
  const hasAnnouncementBar = sig(homeHtml, "announcement-bar", "announcement_bar", "header-top-bar", "promo-bar", "top-bar");
  const hasFreeShippingBar = sig(homeHtml, "free shipping", "free delivery", "livraison gratuite", "شحن مجاني");
  const hasStickyHeader = sig(homeHtml, "sticky-header", "header--sticky", "is-sticky", "header-sticky", "data-sticky");
  const hasHeroCTA = sig(homeHtml, "hero__cta", "hero-cta", "hero__button", "banner__button", "slideshow__btn");
  const hasHeroVideo = sig(homeHtml, "hero__video", "banner__video", "background-video", "video-hero", "<video");
  const hasFeaturedProducts = sig(homeHtml, "featured-products", "featured_products", "featured-collection", "homepage-products");
  const hasFeaturedCollections = sig(homeHtml, "featured-collections", "collection-list", "homepage-collection");
  const hasInstagramFeed = sig(homeHtml, "instagram", "instafeed", "elfsight", "taggbox", "snapwidget");
  const hasTestimonialsSection = sig(homeHtml, "testimonial", "testimonials", "what-our-customers", "customer-say", "reviews-section");
  const hasBrandStory = sig(homeHtml, "our-story", "our story", "about us", "who we are", "notre histoire");

  // Navigation
  const hasMobileMenu = sig(homeHtml, "mobile-menu", "hamburger", "nav-toggle", "menu-toggle", "mobile-nav", "drawer__inner");
  const hasSearchBar = sig(homeHtml, 'type="search"', "predictive-search", "search-input", "search-bar", "search-form");
  const hasSearchAutocomplete = sig(homeHtml, "predictive-search", "search-autocomplete", "search__input--with-suggestions");
  const hasBreadcrumbs = sig(allHtml, "breadcrumb", "breadcrumbs", "crumb");
  const hasMegaMenu = sig(homeHtml, "mega-menu", "megamenu", "mega_menu", "dropdown-menu--large");
  const hasLanguageSwitcher = sig(homeHtml, "language-selector", "locale-switcher", "language_picker", "lang-switcher");
  const hasCurrencySwitcher = sig(homeHtml, "currency-selector", "currency_switcher", "money-format", "currency-converter");
  const hasBackToTop = sig(homeHtml, "back-to-top", "scroll-to-top", "back_to_top");

  // Product Page CRO
  const hasProductReviews = sig(prodHtml + homeHtml, "judge.me", "yotpo", "stamped", "loox", "okendo", "review", "star-rating", "product-reviews");
  const hasStockCounter = sig(prodHtml, "only", "left in stock", "left!", "selling fast", "hurry", "low stock", "limited stock", "inventory_quantity");
  const hasCountdownTimer = sig(allHtml, "countdown", "count-down", "sale-timer", "offer-timer", "deal-timer", "time-left");
  const hasProductVideo = sig(prodHtml, "product-video", "product__video", "video-popup", "youtube.com", "vimeo.com", "<video");
  const hasStickyATC = sig(prodHtml, "sticky-atc", "sticky_atc", "sticky-add-to-cart", "sticky-bar", "product-sticky");
  const hasSizeGuide = sig(prodHtml, "size guide", "size-guide", "size chart", "sizing", "fit guide");
  const hasPaymentIcons = sig(prodHtml, "payment-icons", "payment_icons", "accepted-payments", "visa", "mastercard", "payment-methods");
  const hasShippingInfo = sig(prodHtml, "shipping", "delivery", "free ship", "ships in", "estimated delivery");
  const hasReturnPolicyOnPage = sig(prodHtml, "return", "refund", "money back", "exchange");
  const hasProductBundles = sig(prodHtml, "bundle", "product-bundle", "kit", "pack");
  const hasRecentlyViewed = sig(prodHtml + homeHtml, "recently-viewed", "recently viewed", "browsing history");
  const hasProductUpsells = sig(prodHtml, "you may also like", "customers also bought", "frequently bought together", "related products", "cross-sell", "upsell", "complete the look");
  const hasVariantSwatches = sig(prodHtml, "swatch", "color-swatch", "variant-swatch", "option-swatch");

  // Trust — also check /pages/ content (return policy, about, FAQ often live there)
  const hasReviews = hasProductReviews;
  const hasTrustBadges = sig(allHtml, "trust-badge", "trust_badge", "secure-checkout", "security-seal", "safe checkout", "norton", "mcafee", "verified") || sig(prodHtml, "cash on delivery", "exchange within", "free returns", "easy returns", "money-back", "guarantee", "secure payment");
  const hasReturnPolicy = sig(allHtml + pagesHtml, "return policy", "refund policy", "returns & exchanges", "money back", "30-day", "free return", "سياسة الإرجاع", "استرجاع");
  const hasSecureCheckoutBadge = sig(allHtml, "secure checkout", "secured by", "ssl secured", "100% secure", "safe & secure");
  const hasMoneyBackGuarantee = sig(allHtml, "money-back", "money back guarantee", "30 day guarantee", "satisfaction guarantee");
  const hasPressFeatured = sig(homeHtml, "as seen in", "featured in", "press", "media", "in the news", "as featured");
  const hasSocialProofCounter = sig(prodHtml, "people are viewing", "viewing this", "sold in the last", "recently purchased", "just bought");
  const hasUGC = sig(prodHtml + homeHtml, "photo review", "customer photo", "ugc", "user-generated", "customer images");

  // Email & Retention
  const hasEmailCapture = sig(allHtml, "subscribe", "newsletter", "klaviyo", "mailchimp", "email capture", "get 10%", "sign up", "join our list");
  const hasExitIntent = sig(allHtml, "exit", "leaving", "before you go", "don't go", "exit-intent", "exit_intent");
  const hasWelcomeDiscount = sig(allHtml, "10% off", "15% off", "welcome discount", "first order", "first purchase", "new customer");
  const hasSMSCapture = sig(allHtml, "sms", "text message", "phone number", "postscript", "attentive", "smsbump");
  const hasPushNotifications = sig(allHtml, "push notification", "web push", "pushowl", "firepush", "allow notifications");
  const hasLoyaltyProgram = sig(allHtml, "loyalty", "points", "rewards", "smile.io", "loyaltylion", "growave", "earn points", "vip program");
  const hasWishlist = sig(allHtml, "wishlist", "wish list", "save for later", "favourite", "heart icon");
  const hasAbandonedCartRecovery = sig(allHtml, "klaviyo", "omnisend", "abandoned cart", "cart recovery", "recart", "cartbounty");

  // Urgency
  const hasLimitedTimeOffer = sig(allHtml, "limited time", "sale ends", "offer ends", "ends in", "ends soon", "expires");
  const hasFlashSale = sig(homeHtml, "flash sale", "flash deal", "today only", "24-hour", "48-hour");
  const hasLowStockWarning = hasStockCounter;
  const hasUrgency = hasCountdownTimer || hasStockCounter || hasLimitedTimeOffer || hasFlashSale || hasLowStockWarning;

  // Revenue
  const hasUpsells = hasProductUpsells || sig(prodHtml, "frequently bought together", "upsell-product", "cross-sell");
  const hasCrossSells = sig(prodHtml + collHtml, "you may also like", "customers also bought", "related", "similar products");
  const hasOrderBumps = sig(prodHtml, "order bump", "add on", "add-on offer", "cart add-on");
  const hasGiftWrapping = sig(allHtml, "gift wrap", "gift wrapping", "gifting", "gift box", "gift message");
  const hasSubscription = sig(allHtml, "subscribe & save", "subscribe and save", "subscription", "recurring order", "recharge.com", "rechargepayments", "skio");
  const hasGiftCards = sig(allHtml, "gift card", "gift-card", "e-gift");
  const hasCompareAtPrice = sig(prodHtml + collHtml, "compare-at", "compare_at", "was ", "original-price", "regular-price", "line-through");

  // Cart & Checkout
  const hasCartDrawer = sig(homeHtml, "cart-drawer", "cart__drawer", "ajax-cart", "side-cart", "mini-cart", "drawer-cart");
  const hasCartUpsell = sig(homeHtml, "cart-upsell", "cart upsell", "in cart upsell", "reconvert");
  const hasFreeShippingProgressBar = sig(allHtml, "free-shipping-bar", "shipping-progress", "progress-bar", "add x more", "you are", "away from free");
  const hasExpressCheckout = sig(allHtml, "shop-pay", "shop pay", "apple pay", "google pay", "accelerated-checkout", "dynamic-checkout");
  const hasMultiplePaymentMethods = sig(allHtml, "visa", "mastercard", "american express", "paypal", "stripe");
  const hasCashOnDelivery = sig(allHtml, "cash on delivery", "cod", "pay on delivery", "الدفع عند الاستلام", "cash on pickup");
  const hasInstallmentPayments = sig(allHtml, "afterpay", "klarna", "sezzle", "tabby", "tamara", "cashew", "splitit", "pay in 4", "buy now pay later");

  // Tech & SEO — use sitemap as authoritative source for blog (more reliable than HTML scan)
  const hasBlog = sitemapInfo.hasBlog || sig(homeHtml, "/blogs/", "/articles/", "blog", ".com/blog");
  const hasLiveChat = sig(allHtml, "tidio", "gorgias", "zendesk", "intercom", "freshchat", "livechat", "crisp.chat", "tawk.to");
  const hasOGTags = sig(homeHtml, 'og:title', 'og:image', 'property="og:');
  const hasSchemaMarkup = sig(homeHtml + prodHtml, '"@context"', 'application/ld+json', '"@type"');
  const hasCanonicalTags = sig(homeHtml, 'rel="canonical"');
  const hasWebPImages = sig(allHtml, ".webp", "format=webp", "image/webp");
  const hasLazyLoading = sig(allHtml, 'loading="lazy"', "lazyload", "lazy-load");
  const hasCookieConsent = sig(homeHtml, "cookie", "gdpr", "cookie consent", "cookie-consent", "cookie banner");
  const hasGTM = sig(homeHtml, "googletagmanager.com", "gtm.js", "GTM-");
  const hasFacebookPixel = sig(allHtml, "facebook pixel", "fbq(", "connect.facebook.net", "fb_pixel");
  const hasTikTokPixel = sig(allHtml, "tiktok pixel", "analytics.tiktok.com", "ttq.track");
  const hasGoogleAnalytics = sig(allHtml, "google-analytics.com", "gtag(", "ga('send'", "G-", "UA-");

  return {
    url: base,
    html: homeHtml,
    productPageHtml: prodHtml,
    collectionPageHtml: collHtml,
    title,
    metaDescription,
    hasSSL,
    loadTimeSeconds,
    imageCount,
    productCount,
    detectedApps,
    hasAnnouncementBar,
    hasFreeShippingBar,
    hasStickyHeader,
    hasHeroCTA,
    hasHeroVideo,
    hasFeaturedProducts,
    hasFeaturedCollections,
    hasInstagramFeed,
    hasTestimonialsSection,
    hasBrandStory,
    hasMobileMenu,
    hasSearchBar,
    hasSearchAutocomplete,
    hasBreadcrumbs,
    hasMegaMenu,
    hasLanguageSwitcher,
    hasCurrencySwitcher,
    hasBackToTop,
    hasProductReviews,
    hasStockCounter,
    hasCountdownTimer,
    hasProductVideo,
    hasStickyATC,
    hasSizeGuide,
    hasPaymentIcons,
    hasShippingInfo,
    hasReturnPolicyOnPage,
    hasProductBundles,
    hasRecentlyViewed,
    hasProductUpsells,
    hasVariantSwatches,
    hasReviews,
    hasTrustBadges,
    hasReturnPolicy,
    hasSecureCheckoutBadge,
    hasMoneyBackGuarantee,
    hasPressFeatured,
    hasSocialProofCounter,
    hasUGC,
    hasEmailCapture,
    hasExitIntent,
    hasWelcomeDiscount,
    hasSMSCapture,
    hasPushNotifications,
    hasLoyaltyProgram,
    hasWishlist,
    hasAbandonedCartRecovery,
    hasUrgency,
    hasLimitedTimeOffer,
    hasFlashSale,
    hasLowStockWarning,
    hasUpsells,
    hasCrossSells,
    hasOrderBumps,
    hasGiftWrapping,
    hasSubscription,
    hasGiftCards,
    hasCompareAtPrice,
    hasCartDrawer,
    hasCartUpsell,
    hasFreeShippingProgressBar,
    hasExpressCheckout,
    hasMultiplePaymentMethods,
    hasCashOnDelivery,
    hasInstallmentPayments,
    hasBlog,
    hasLiveChat,
    hasOGTags,
    hasSchemaMarkup,
    hasCanonicalTags,
    hasWebPImages,
    hasLazyLoading,
    hasCookieConsent,
    hasGTM,
    hasFacebookPixel,
    hasTikTokPixel,
    hasGoogleAnalytics,
  };
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export function calculateScores(data: RawStoreData) {
  // CRO Score (25% weight) — conversion optimization signals
  let croScore = 30;
  if (data.hasReviews) croScore += 12;
  if (data.hasTrustBadges) croScore += 8;
  if (data.hasUrgency) croScore += 7;
  if (data.hasEmailCapture) croScore += 6;
  if (data.hasUpsells) croScore += 6;
  if (data.hasCompareAtPrice) croScore += 4;
  if (data.hasWelcomeDiscount) croScore += 4;
  if (data.hasExitIntent) croScore += 3;
  if (data.hasStickyATC) croScore += 3;
  if (data.hasSocialProofCounter) croScore += 3;
  if (data.hasMoneyBackGuarantee) croScore += 3;
  if (data.hasFreeShippingProgressBar) croScore += 3;
  if (data.hasCartUpsell) croScore += 3;
  if (!data.hasReviews) croScore -= 12;
  if (!data.hasTrustBadges) croScore -= 8;
  if (!data.hasEmailCapture) croScore -= 6;
  croScore = Math.min(100, Math.max(0, croScore));

  // UX Score (20% weight) — user experience & navigation
  let uxScore = 35;
  if (data.hasMobileMenu) uxScore += 15;
  if (data.hasSearchBar) uxScore += 8;
  if (data.hasSearchAutocomplete) uxScore += 5;
  if (data.hasLiveChat) uxScore += 7;
  if (data.hasReturnPolicy) uxScore += 5;
  if (data.hasBreadcrumbs) uxScore += 4;
  if (data.hasStickyHeader) uxScore += 4;
  if (data.hasCartDrawer) uxScore += 4;
  if (data.hasWishlist) uxScore += 3;
  if (data.hasBackToTop) uxScore += 2;
  if (!data.hasMobileMenu) uxScore -= 15;
  if (!data.hasSearchBar) uxScore -= 8;
  uxScore = Math.min(100, Math.max(0, uxScore));

  // SEO Score (15% weight)
  let seoScore = 25;
  if (data.title && data.title.length >= 10 && data.title.length <= 70) seoScore += 15;
  else if (data.title) seoScore += 8;
  if (data.metaDescription && data.metaDescription.length >= 50 && data.metaDescription.length <= 160) seoScore += 15;
  else if (data.metaDescription) seoScore += 8;
  if (data.hasBlog) seoScore += 10;
  if (data.hasSSL) seoScore += 10;
  if (data.hasOGTags) seoScore += 8;
  if (data.hasSchemaMarkup) seoScore += 8;
  if (data.hasCanonicalTags) seoScore += 5;
  if (!data.title) seoScore -= 15;
  if (!data.metaDescription) seoScore -= 12;
  seoScore = Math.min(100, Math.max(0, seoScore));

  // Speed Score (15% weight)
  let speedScore = 70;
  if (data.loadTimeSeconds < 1.5) speedScore = 95;
  else if (data.loadTimeSeconds < 2.5) speedScore = 85;
  else if (data.loadTimeSeconds < 3.5) speedScore = 70;
  else if (data.loadTimeSeconds < 5) speedScore = 50;
  else if (data.loadTimeSeconds < 7) speedScore = 30;
  else speedScore = 15;
  if (data.hasWebPImages) speedScore += 5;
  if (data.hasLazyLoading) speedScore += 5;
  if (data.imageCount > 80) speedScore -= 10;
  speedScore = Math.min(100, Math.max(0, speedScore));

  // Branding Score (10% weight)
  let brandingScore = 30;
  if (data.title) brandingScore += 10;
  if (data.metaDescription) brandingScore += 8;
  if (data.hasBlog) brandingScore += 8;
  if (data.hasInstagramFeed) brandingScore += 8;
  if (data.hasTestimonialsSection) brandingScore += 8;
  if (data.hasPressFeatured) brandingScore += 8;
  if (data.hasBrandStory) brandingScore += 8;
  if (data.hasHeroVideo) brandingScore += 6;
  if (data.hasUGC) brandingScore += 6;
  brandingScore = Math.min(100, Math.max(0, brandingScore));

  // Accessibility Score (10% weight)
  let accessibilityScore = 40;
  if (data.hasMobileMenu) accessibilityScore += 15;
  if (data.hasSearchBar) accessibilityScore += 10;
  if (data.hasSSL) accessibilityScore += 10;
  if (data.hasLanguageSwitcher) accessibilityScore += 8;
  if (data.hasCurrencySwitcher) accessibilityScore += 5;
  if (data.hasCookieConsent) accessibilityScore += 5;
  accessibilityScore = Math.min(100, Math.max(0, accessibilityScore));

  // Technical Score (5% weight)
  let technicalScore = 30;
  if (data.hasSSL) technicalScore += 20;
  if (data.hasSchemaMarkup) technicalScore += 10;
  if (data.hasGTM) technicalScore += 8;
  if (data.hasCanonicalTags) technicalScore += 8;
  if (data.hasWebPImages) technicalScore += 8;
  if (data.hasLazyLoading) technicalScore += 8;
  if (data.hasOGTags) technicalScore += 8;
  if (data.detectedApps.length > 0) technicalScore += 5;
  if (data.loadTimeSeconds < 3) technicalScore += 5;
  technicalScore = Math.min(100, Math.max(0, technicalScore));

  const overallScore = Math.round(
    croScore * 0.25 +
    uxScore * 0.20 +
    seoScore * 0.15 +
    speedScore * 0.15 +
    brandingScore * 0.10 +
    accessibilityScore * 0.10 +
    technicalScore * 0.05
  );

  return { overallScore, croScore, uxScore, seoScore, speedScore, brandingScore, accessibilityScore, technicalScore };
}

// ─── Findings ─────────────────────────────────────────────────────────────────

export function generateFindings(data: RawStoreData): Finding[] {
  const findings: Finding[] = [];

  // ── CRITICAL ───────────────────────────────────────────────────────────────
  if (!data.hasSSL) {
    findings.push({ category: "Technical", severity: "critical", title: "No SSL Certificate (HTTPS)", description: "Store is running on HTTP. Browsers show 'Not Secure' warnings, Google penalizes this, and Shopify Payments won't work.", impact: "Up to 80% of visitors will immediately leave. Google ranks you lower.", estimatedRevenueLoss: "$3,000–$8,000/month" });
  }

  if (!data.hasReviews) {
    findings.push({ category: "CRO", severity: "critical", title: "Zero Customer Reviews or Social Proof", description: "No review app detected across homepage, product pages. 95% of online shoppers read reviews before buying.", impact: "Conversion rate is typically 15–25% lower without reviews.", estimatedRevenueLoss: "$3,000–$8,000/month" });
  }

  if (data.loadTimeSeconds > 6) {
    findings.push({ category: "Speed", severity: "critical", title: `Critical Page Speed: ${data.loadTimeSeconds.toFixed(1)}s Load Time`, description: "Homepage takes over 6 seconds to load. Google's threshold for a 'poor' experience is 4s. Mobile users won't wait.", impact: "Each extra second reduces conversions by ~7%. At 6s you're losing 35%+ of conversions vs a fast site.", estimatedRevenueLoss: "$4,000–$10,000/month" });
  }

  // ── HIGH ──────────────────────────────────────────────────────────────────
  if (!data.hasEmailCapture) {
    findings.push({ category: "CRO", severity: "high", title: "No Email Capture / Newsletter Popup", description: "No email capture mechanism found. Email marketing generates $42 ROI per $1 spent — it's the highest-ROI channel in ecommerce.", impact: "Missing 2–4% of visitors who would subscribe, losing a lifetime re-engagement channel.", estimatedRevenueLoss: "$2,000–$5,000/month" });
  }

  if (!data.hasTrustBadges) {
    findings.push({ category: "CRO", severity: "high", title: "No Trust Badges or Security Signals", description: "No trust badges, security seals, or 'secure checkout' messaging near the add-to-cart button or checkout.", impact: "Trust signals lift checkout conversion by 10–18%, especially on first-time purchase.", estimatedRevenueLoss: "$1,500–$4,000/month" });
  }

  if (!data.hasUpsells && !data.hasProductUpsells) {
    findings.push({ category: "Revenue", severity: "high", title: "No Upsells, Cross-sells, or Product Recommendations", description: "No 'You May Also Like', 'Frequently Bought Together', or in-cart upsell sections detected on product pages.", impact: "Upsells alone can increase AOV by 10–30%. Industry average: 3–5% of revenue from upsells.", estimatedRevenueLoss: "$2,000–$6,000/month" });
  }

  if (!data.hasMobileMenu) {
    findings.push({ category: "UX", severity: "high", title: "No Optimized Mobile Navigation", description: "No hamburger menu or mobile-optimized navigation detected. 70%+ of your traffic is likely on mobile.", impact: "Poor mobile navigation directly causes high bounce rates and abandoned sessions.", estimatedRevenueLoss: "$2,000–$5,000/month" });
  }

  if (!data.hasUrgency) {
    findings.push({ category: "CRO", severity: "high", title: "No Urgency or Scarcity Tactics", description: "No countdown timers, stock counters ('Only 3 left!'), or limited-time sale banners found.", impact: "Urgency is one of the most proven conversion levers. Can lift CVR by 8–18%.", estimatedRevenueLoss: "$1,000–$3,000/month" });
  }

  if (!data.hasExpressCheckout) {
    findings.push({ category: "CRO", severity: "high", title: "No Express Checkout (Shop Pay / Apple Pay / Google Pay)", description: "No one-click checkout buttons detected. These reduce checkout friction dramatically.", impact: "Shop Pay increases checkout conversion by up to 50% vs. guest checkout. Critical for mobile buyers.", estimatedRevenueLoss: "$2,000–$5,000/month" });
  }

  if (data.loadTimeSeconds > 3.5 && data.loadTimeSeconds <= 6) {
    findings.push({ category: "Speed", severity: "high", title: `Slow Page Load: ${data.loadTimeSeconds.toFixed(1)}s`, description: "Homepage takes longer than Google's 3.5s recommended threshold for Core Web Vitals.", impact: "Every second of delay reduces conversions by ~7% and hurts Google ranking.", estimatedRevenueLoss: "$1,500–$4,000/month" });
  }

  // ── MEDIUM ────────────────────────────────────────────────────────────────
  if (!data.metaDescription) {
    findings.push({ category: "SEO", severity: "medium", title: "Missing Meta Description", description: "No meta description tag on the homepage. Google shows a random page snippet instead of your crafted message.", impact: "A good meta description can improve organic CTR by 5–10%.", });
  }

  if (!data.hasSchemaMarkup) {
    findings.push({ category: "SEO", severity: "medium", title: "No Structured Data / Schema Markup", description: "No JSON-LD schema (Product, Organization, BreadcrumbList) detected. Schema enables rich results in Google.", impact: "Rich results (star ratings in SERP) can improve CTR by 20–30%.", });
  }

  if (!data.hasCartDrawer) {
    findings.push({ category: "UX", severity: "medium", title: "No Slide-Out Cart Drawer", description: "Store redirects to /cart page instead of using an AJAX cart drawer. This breaks the shopping flow.", impact: "Cart drawer reduces friction and keeps users on the shopping page, increasing multi-item orders.", });
  }

  if (!data.hasLiveChat) {
    findings.push({ category: "UX", severity: "medium", title: "No Live Chat or Pre-Purchase Support", description: "No chat widget detected. Pre-purchase questions go unanswered, causing hesitation and abandonment.", impact: "Live chat increases conversions by 12% and reduces cart abandonment.", });
  }

  if (!data.hasFreeShippingBar && !data.hasFreeShippingProgressBar) {
    findings.push({ category: "Revenue", severity: "medium", title: "No Free Shipping Threshold / Progress Bar", description: "No 'Spend $X more for free shipping' bar detected. This is a proven AOV driver.", impact: "Free shipping thresholds increase AOV by 15–25% on average.", });
  }

  if (!data.hasCompareAtPrice) {
    findings.push({ category: "CRO", severity: "medium", title: "No Compare-At (Strikethrough) Pricing", description: "No crossed-out 'was' pricing detected. Anchoring perception of value is a basic CRO tactic.", impact: "Compare-at pricing increases perceived value and can lift CVR by 5–10%.", });
  }

  if (!data.hasStickyATC) {
    findings.push({ category: "CRO", severity: "medium", title: "No Sticky Add-to-Cart Button", description: "The ATC button disappears as users scroll down the product page. Mobile users have to scroll back up to add.", impact: "Sticky ATC buttons improve mobile add-to-cart rate by 8–15%.", });
  }

  if (!data.hasReturnPolicy) {
    findings.push({ category: "Trust", severity: "medium", title: "Return Policy Not Visible / Easy to Find", description: "No clear return policy found prominently. Shoppers need to see your return policy before buying.", impact: "Visible return policy reduces pre-purchase anxiety and can lift CVR by 5–8%.", });
  }

  if (!data.hasPaymentIcons) {
    findings.push({ category: "Trust", severity: "medium", title: "No Payment Method Icons on Product Page", description: "Payment method icons (Visa, Mastercard, PayPal) not detected near the ATC button.", impact: "Payment icons near CTA increase trust and reduce checkout hesitation.", });
  }

  // ── LOW ───────────────────────────────────────────────────────────────────
  if (!data.hasBlog) {
    findings.push({ category: "SEO", severity: "low", title: "No Blog or Content Hub", description: "No blog detected. Content marketing is the most cost-effective long-term traffic source.", impact: "Blogs generate 3× more leads than paid ads at 62% less cost.", });
  }

  if (!data.hasInstagramFeed && !data.hasUGC) {
    findings.push({ category: "Branding", severity: "low", title: "No Social Media Feed or UGC Integration", description: "No Instagram feed or customer photos section on homepage or product pages.", impact: "UGC and social proof photos increase product page conversion by 5–10%.", });
  }

  if (!data.hasWishlist) {
    findings.push({ category: "UX", severity: "low", title: "No Wishlist / Save for Later Feature", description: "No wishlist functionality detected. Wishlists capture purchase intent and enable re-marketing.", impact: "Wishlists recover 12% of visitors who weren't ready to buy today.", });
  }

  if (!data.hasLoyaltyProgram) {
    findings.push({ category: "Revenue", severity: "low", title: "No Loyalty or Rewards Program", description: "No loyalty points or rewards system detected. Retention is 5× cheaper than acquisition.", impact: "Loyalty programs increase repeat purchase rate by 20–40%.", });
  }

  if (!data.hasOGTags) {
    findings.push({ category: "SEO", severity: "low", title: "Missing Open Graph Tags", description: "No OG meta tags detected. Links shared on WhatsApp, Facebook, Instagram won't show rich previews.", impact: "OG tags improve click-through on shared links by 3–5×.", });
  }

  return findings;
}

// ─── Recommendations ──────────────────────────────────────────────────────────

export function generateRecommendations(data: RawStoreData, findings: Finding[]): Recommendation[] {
  const recs: Recommendation[] = [];
  const hasFinding = (keyword: string) => findings.some((f) => f.title.toLowerCase().includes(keyword.toLowerCase()));

  if (hasFinding("Reviews")) {
    recs.push({ priority: 1, category: "CRO", title: "Install Judge.me or Loox for Product Reviews", description: "Collect and display star ratings and photo reviews on every product page.", effort: "low", impact: "high", estimatedLift: "+15–25% CVR on product pages", howToFix: "1. Install Judge.me (free plan available) from the Shopify App Store.\n2. Enable post-purchase auto-request emails.\n3. Import any existing reviews from email/WhatsApp.\n4. Display star ratings on collection pages.\n5. Enable Q&A feature for pre-purchase questions." });
  }

  if (hasFinding("Email Capture")) {
    recs.push({ priority: 1, category: "Revenue", title: "Add Exit-Intent Popup with Welcome Discount", description: "Capture emails with a 10% off first order offer using an exit-intent trigger.", effort: "low", impact: "high", estimatedLift: "+2–4% email capture rate → $2,000–$5,000/month", howToFix: "1. Install Privy or Klaviyo.\n2. Create an exit-intent popup: '10% off your first order — enter your email'.\n3. Set up a 5-email welcome flow: Welcome → Brand story → Best sellers → Social proof → Last chance.\n4. Add embedded email form in footer as secondary capture." });
  }

  if (hasFinding("Express Checkout")) {
    recs.push({ priority: 1, category: "CRO", title: "Enable Shop Pay & Apple Pay Express Checkout", description: "Enable one-click checkout buttons to remove payment friction, especially on mobile.", effort: "low", impact: "high", estimatedLift: "+30–50% mobile checkout conversion", howToFix: "1. Go to Shopify Admin → Settings → Payments.\n2. Enable Shopify Payments (required for Shop Pay).\n3. Enable Apple Pay and Google Pay in the same settings.\n4. These buttons appear automatically on product and cart pages.\n5. Consider enabling Shop Pay Installments for higher AOV." });
  }

  if (hasFinding("Upsell") || hasFinding("Cross-sell")) {
    recs.push({ priority: 1, category: "Revenue", title: "Implement 'Frequently Bought Together' + Post-Purchase Upsell", description: "Add product recommendations on PDP and a one-click post-purchase upsell.", effort: "medium", impact: "high", estimatedLift: "+15–30% AOV", howToFix: "1. Install 'Frequently Bought Together' app.\n2. Install ReConvert for post-purchase upsell (shows after payment before order confirmation).\n3. Configure cart-drawer upsell showing the best complementary product.\n4. Create curated bundles with 5–10% discount." });
  }

  if (hasFinding("Trust Badges")) {
    recs.push({ priority: 1, category: "CRO", title: "Add Trust Badges Below Add-to-Cart Button", description: "Display SSL Secure, Money-Back Guarantee, Free Returns, and accepted payment icons directly below ATC.", effort: "low", impact: "high", estimatedLift: "+8–15% checkout conversion", howToFix: "1. Use a trust badge app (e.g., 'Trust Badges Bear' — free) or add manually via theme.\n2. Place 4 badges: 🔒 Secure Checkout | 🔄 Easy Returns | ✅ Money-Back Guarantee | 📦 Fast Shipping.\n3. Add accepted payment icons: Visa, Mastercard, PayPal, Apple Pay.\n4. Add 'As Seen In' press logos if available." });
  }

  if (hasFinding("Urgency")) {
    recs.push({ priority: 2, category: "CRO", title: "Add Scarcity & Urgency to Product Pages", description: "Display live stock counters, countdown timers on sales, and 'X people viewing' social proof.", effort: "low", impact: "medium", estimatedLift: "+8–18% CVR on featured products", howToFix: "1. Enable inventory tracking in Shopify and show 'Only X left' when stock < 10.\n2. Add a countdown timer app (e.g., Urgency Bear) for sale end dates.\n3. Add 'X people are viewing this right now' with Fomo or Sales Pop.\n4. Use announcement bar for 'Sale ends in [timer]' during campaigns." });
  }

  if (hasFinding("Free Shipping")) {
    recs.push({ priority: 2, category: "Revenue", title: "Add Free Shipping Progress Bar to Cart", description: "Show 'You're $X away from free shipping' to motivate customers to add more items.", effort: "low", impact: "medium", estimatedLift: "+15–25% AOV", howToFix: "1. Install 'Free Shipping Bar' by Hextom (free).\n2. Set a threshold 15–20% above your current AOV.\n3. Show progress in the cart drawer and product pages.\n4. Display it in the announcement bar sitewide." });
  }

  if (hasFinding("Slow") || hasFinding("Speed")) {
    recs.push({ priority: 1, category: "Technical", title: "Emergency Page Speed Optimization", description: "Critical speed issues detected. Optimize images, remove unused apps, enable lazy loading.", effort: "medium", impact: "high", estimatedLift: "+7–20% CVR from speed improvement", howToFix: "1. Compress all images to WebP format (use Crush.pics or TinyPNG).\n2. Audit installed apps — remove any not actively used (each adds 50–200ms).\n3. Enable lazy loading in theme settings.\n4. Enable a CDN (Cloudflare free tier).\n5. Defer non-critical JavaScript.\n6. Consider switching to a faster theme (Dawn, Prestige, Impulse)." });
  }

  if (hasFinding("Sticky Add-to-Cart")) {
    recs.push({ priority: 2, category: "CRO", title: "Add Sticky Add-to-Cart Bar for Mobile", description: "A sticky ATC bar that follows users as they scroll the product page removes the #1 mobile friction point.", effort: "low", impact: "medium", estimatedLift: "+8–15% mobile ATC rate", howToFix: "1. Many premium themes include this (check theme settings).\n2. Or install 'Sticky Add to Cart' by Codeinspiration.\n3. Include product name, price, variant selector, and ATC button in the sticky bar." });
  }

  if (hasFinding("Meta Description") || hasFinding("Schema")) {
    recs.push({ priority: 2, category: "SEO", title: "Fix SEO Fundamentals Across All Pages", description: "Add meta descriptions, JSON-LD schema, and alt text for all product images.", effort: "medium", impact: "medium", estimatedLift: "+20–40% organic traffic in 3–6 months", howToFix: "1. Write unique meta titles (50–60 chars) and descriptions (150–160 chars) for all products.\n2. Install SearchPie or Smart SEO for bulk SEO management.\n3. Add JSON-LD Product schema to product pages.\n4. Add alt text to every product image.\n5. Submit sitemap.xml to Google Search Console." });
  }

  if (!data.hasLiveChat) {
    recs.push({ priority: 2, category: "UX", title: "Install Live Chat for Pre-Purchase Support", description: "Add Tidio (free) to answer sizing, shipping, and product questions in real time.", effort: "low", impact: "medium", estimatedLift: "+12% assisted conversion rate", howToFix: "1. Install Tidio (has a generous free plan).\n2. Create FAQ auto-responses for top 10 questions.\n3. Set up a chatbot to capture emails when offline.\n4. Enable mobile push notifications for chats." });
  }

  if (!data.hasLoyaltyProgram) {
    recs.push({ priority: 3, category: "Revenue", title: "Launch a Loyalty & Referral Program", description: "Implement Smile.io or Growave to reward repeat customers and referrals.", effort: "medium", impact: "medium", estimatedLift: "+20–35% repeat purchase rate", howToFix: "1. Install Smile.io (free up to 200 orders/month).\n2. Set up: Points for purchase, birthday rewards, referral program.\n3. Add a 'Rewards' link in the navigation.\n4. Send a launch email to existing customers.\n5. Add points balance to the customer account page." });
  }

  if (!data.hasSubscription) {
    recs.push({ priority: 3, category: "Revenue", title: "Add Subscribe & Save for Repeat-Purchase Products", description: "Convert best-sellers to subscription model for predictable recurring revenue.", effort: "medium", impact: "high", estimatedLift: "+15–25% recurring revenue", howToFix: "1. Install ReCharge or Skio.\n2. Identify products with high repurchase rate.\n3. Offer 10–15% discount on subscription.\n4. Add subscription option widget to product pages." });
  }

  return recs;
}

// ─── Opportunities ────────────────────────────────────────────────────────────

export function generateOpportunities(data: RawStoreData): Opportunity[] {
  const opps: Opportunity[] = [];

  opps.push({ title: "Automated Email Flow Revenue Stream", description: "Set up 6 automated Klaviyo/Omnisend flows: Welcome Series, Abandoned Cart (3-step), Browse Abandonment, Post-Purchase Upsell, Win-Back, and VIP Tier. These run 24/7 with zero ad spend.", estimatedValue: "$3,000–$15,000/month in automated revenue", timeframe: "2–3 weeks to set up" });

  if (!data.hasInstallmentPayments) {
    opps.push({ title: "BNPL / Pay-Later Integration for Higher AOV", description: "Enable Tabby, Tamara (Middle East), or Klarna to let customers split payments. Proven to increase AOV by 40–80% and conversion on high-ticket items.", estimatedValue: "+30–80% AOV on items above $100", timeframe: "3–5 days to integrate" });
  }

  if (!data.hasLoyaltyProgram) {
    opps.push({ title: "Loyalty Program → LTV Multiplier", description: "A simple points-for-purchase + referral program. Referred customers have 16% higher LTV and refer others at 4× the rate.", estimatedValue: "+20–35% customer LTV", timeframe: "1–2 weeks to launch" });
  }

  opps.push({ title: "CRO A/B Testing Sprint", description: "Run 5 focused A/B tests: hero CTA copy, product image order, ATC button color/text, checkout form length, and free shipping threshold. Each test runs 2 weeks.", estimatedValue: "+10–30% overall revenue from winning variants", timeframe: "10 weeks for all 5 tests" });

  if (data.hasFacebookPixel || data.hasTikTokPixel) {
    opps.push({ title: "Paid Retargeting with Dynamic Product Ads", description: "Run Facebook/TikTok Dynamic Product Ads targeting visitors who viewed products but didn't purchase. ROAS of 4–10× is typical for retargeting.", estimatedValue: "4–10× ROAS on retargeting spend", timeframe: "1 week to set up campaigns" });
  }

  if (!data.hasCashOnDelivery) {
    opps.push({ title: "Enable Cash on Delivery for Lebanon/MENA Market", description: "COD is the dominant payment method in Lebanon and the wider Arab world. Stores without COD lose 40–60% of potential orders in this market.", estimatedValue: "+40–60% order volume in Lebanese/MENA market", timeframe: "1 day to enable" });
  }

  return opps;
}
