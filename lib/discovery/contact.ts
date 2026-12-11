/**
 * Contact extraction for a store: WhatsApp (chat bubbles / wa.me links), phone numbers,
 * Instagram and Facebook. Reads the raw HTML (including scripts), because WhatsApp chat
 * bubble apps keep the number in their JS config. Lebanon-focused number normalisation.
 */

export interface StoreContacts {
  /** Digits only with country code, e.g. 96171123456 — usable as https://wa.me/<number> */
  whatsapp: string | null;
  whatsappSource: "link" | "widget" | "phone" | null;
  /** Other Lebanese phone numbers found (digits with country code) */
  phones: string[];
  instagram: string | null;
  facebook: string | null;
}

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

/** Normalise to 961XXXXXXX(X). Returns null if it isn't a plausible Lebanese number. */
export function normalizeLebanesePhone(raw: string): string | null {
  let d = raw.replace(/[^\d]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("961")) d = d.slice(3);
  else if (d.startsWith("0")) d = d.slice(1);
  // national significant number: 7 digits (03 xxxxxx / 1-9 landline) or 8 digits (70/71/76/78/79/81 xxxxxx)
  if (/^(3\d{6}|(70|71|76|78|79|81)\d{6})$/.test(d)) return "961" + d; // mobile
  if (/^[1456789]\d{6}$/.test(d)) return "961" + d; // landline
  return null;
}

export function isLebaneseMobile(n: string): boolean {
  return /^961(3\d{6}|(70|71|76|78|79|81)\d{6})$/.test(n);
}

const IG_IGNORE = new Set([
  "p", "reel", "reels", "explore", "accounts", "stories", "tv", "shopify", "about", "legal",
  "sharer", "share", "direct", "web", "developer", "instagram", "privacy", "oauth", "embed",
]);
const FB_IGNORE = new Set([
  "sharer", "sharer.php", "share.php", "tr", "plugins", "dialog", "login", "policies", "help",
  "facebook", "privacy", "business", "groups", "events", "watch", "profile.php", "pages",
]);

async function fetchHtml(url: string): Promise<string> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(9000) });
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  }
}

function mostFrequent(items: string[]): string | null {
  if (!items.length) return null;
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i, (counts.get(i) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

export function extractContactsFromHtml(html: string): StoreContacts {
  const waLinks: string[] = [];
  const waWidget: string[] = [];
  const phones: string[] = [];

  // 1. Explicit WhatsApp links (floating button, footer, product "order on WhatsApp")
  for (const m of html.matchAll(/(?:wa\.me\/|whatsapp:\/\/send\?[^"'\s]*?phone=|(?:api|web)\.whatsapp\.com\/send\/?\?[^"'\s]*?phone=)(\+?\d{8,15})/gi)) {
    const n = normalizeLebanesePhone(m[1]);
    if (n) waLinks.push(n);
  }

  // 2. Chat-bubble widget configs (WhatsHelp, Elfsight, GetButton, Chaty, etc.):
  //    a phone-looking value near the word "whatsapp" in attributes/JSON/JS.
  for (const m of html.matchAll(/whats?app[^<>]{0,160}?(\+?\d[\d\s().-]{6,16}\d)/gi)) {
    const n = normalizeLebanesePhone(m[1]);
    if (n) waWidget.push(n);
  }
  for (const m of html.matchAll(/["'](?:phone|phone_?number|whatsapp_?number|wa_?number|number|mobile)["']\s*[:=]\s*["'](\+?\d[\d\s().-]{6,16}\d)["']/gi)) {
    const n = normalizeLebanesePhone(m[1]);
    if (n) waWidget.push(n);
  }

  // 3. Plain phone numbers: tel: links and +961 / 03 xxx xxx text
  for (const m of html.matchAll(/tel:\s*(\+?[\d\s().-]{7,18}\d)/gi)) {
    const n = normalizeLebanesePhone(m[1]);
    if (n) phones.push(n);
  }
  for (const m of html.matchAll(/"telephone"\s*:\s*"([^"]{7,25})"/gi)) {
    const n = normalizeLebanesePhone(m[1]);
    if (n) phones.push(n);
  }
  const visible = html.replace(/<(script|style)[\s\S]*?<\/>/gi, " ").replace(/<[^>]+>/g, " ");
  for (const m of visible.matchAll(
    /(?:\+|00)\s?961[\s./-]?\d[\d\s./-]{6,10}\d|(?:03|0?(?:70|71|76|78|79|81))[\s./-]?\d{3}[\s./-]?\d{3}|0[1456789][\s./-]?\d{3}[\s./-]?\d{3}/g,
  )) {
    const n = normalizeLebanesePhone(m[0]);
    if (n) phones.push(n);
  }

  // Pick WhatsApp: explicit link > widget config > first mobile number from the page
  let whatsapp: string | null = null;
  let whatsappSource: StoreContacts["whatsappSource"] = null;
  if (waLinks.length) { whatsapp = mostFrequent(waLinks); whatsappSource = "link"; }
  else if (waWidget.length) { whatsapp = mostFrequent(waWidget); whatsappSource = "widget"; }
  else {
    const mobile = phones.find(isLebaneseMobile);
    if (mobile) { whatsapp = mobile; whatsappSource = "phone"; }
  }

  // Instagram / Facebook
  const ig: string[] = [];
  for (const m of html.matchAll(/(?:instagram\.com|ig\.me\/m?)\/([A-Za-z0-9._]{2,30})/gi)) {
    const h = m[1].replace(/\.+$/, "");
    if (!IG_IGNORE.has(h.toLowerCase())) ig.push(h);
  }
  const fb: string[] = [];
  for (const m of html.matchAll(/facebook\.com\/([A-Za-z0-9._-]{3,60})/gi)) {
    if (!FB_IGNORE.has(m[1].toLowerCase())) fb.push(m[1]);
  }

  const uniquePhones = [...new Set(phones)].filter((p) => p !== whatsapp);
  return {
    whatsapp,
    whatsappSource,
    phones: uniquePhones.slice(0, 4),
    instagram: mostFrequent(ig),
    facebook: mostFrequent(fb),
  };
}

const SKIP_SCRIPT = /googletagmanager|google-analytics|facebook\.net|shopifycloud|\/cdn\/shop\/t\/|trekkie|monorail|hotjar|clarity\.ms|tiktok|klaviyo|pinterest|snap(chat)?\.com|doubleclick|web-pixel|wpm\//i;
const WIDGET_HINT = /whats|wa[-_.\/]|wapp|chat|carthike|elfsight|getbutton|whatshelp|chaty|click-?to|floating|widget|contact|messenger|support/i;

/** Numbers with an explicit 961 prefix (safe to trust inside third-party JS/JSON). */
function prefixedNumbers(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(?:\+|00|(?<![\d]))961[\s-]?\d[\d\s-]{6,9}\d/g)) {
    const n = normalizeLebanesePhone(m[0]);
    if (n) out.push(n);
  }
  return out;
}

/**
 * WhatsApp chat bubbles usually load their number at runtime from a third-party script
 * or API (Carthike, Elfsight, GetButton, WhatsHelp, Chaty, app-block assets...).
 * Follow those and read the number out of them.
 */
async function resolveWidgetNumbers(html: string, baseUrl: string): Promise<string[]> {
  const srcs = new Set<string>();
  for (const m of html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) {
    try {
      const abs = new URL(m[1].replace(/&amp;/g, "&"), baseUrl).toString();
      if (!SKIP_SCRIPT.test(abs) && WIDGET_HINT.test(abs)) srcs.add(abs);
    } catch { /* ignore bad src */ }
  }
  // Shopify ScriptTag apps are injected by an inline loader: var urls = ["https:\/\/app.com\/x.js?shop=..."]
  for (const m of html.matchAll(/var urls = (\[[^\]]*\])/g)) {
    try {
      for (const u of JSON.parse(m[1]) as string[]) {
        const abs = new URL(u, baseUrl).toString();
        if (!SKIP_SCRIPT.test(abs)) srcs.add(abs); // app scripts: always inspect
      }
    } catch { /* ignore malformed loader */ }
  }
  const urls = [...srcs].slice(0, 10);

  // Vendor config APIs
  for (const src of [...urls]) {
    if (/configs\.carthike\.com/.test(src)) {
      const shop = new URL(src).searchParams.get("shop");
      if (shop) urls.push(`https://whatsapp.carthike.com/api/chat/public/config?shop=${encodeURIComponent(shop)}`);
    }
  }
  const elf = html.match(/elfsight-app-([0-9a-f-]{36})/i);
  if (elf) urls.push(`https://core.service.elfsight.com/p/boot/?w=${elf[1]}`);

  const texts = await Promise.all(urls.map((u) => fetchHtml(u)));
  return texts.flatMap(prefixedNumbers);
}

/** Fetch homepage + contact pages and extract contacts (including WhatsApp widgets). */
export async function extractStoreContacts(storeUrl: string): Promise<StoreContacts> {
  const base = storeUrl.replace(/\/$/, "");
  const pages = await Promise.all(
    ["", "/pages/contact", "/pages/contact-us", "/pages/about-us"].map((p) => fetchHtml(base + p)),
  );
  const html = pages.join("\n");
  const contacts = extractContactsFromHtml(html);

  // No explicit WhatsApp link yet: look inside chat-bubble widgets
  if (contacts.whatsappSource !== "link") {
    const widget = await resolveWidgetNumbers(pages[0] || html, base + "/");
    const mobile = widget.find(isLebaneseMobile) ?? widget[0];
    if (mobile) {
      contacts.phones = [...new Set([contacts.whatsapp, ...contacts.phones].filter((x): x is string => !!x && x !== mobile))].slice(0, 4);
      contacts.whatsapp = mobile;
      contacts.whatsappSource = "widget";
    }
  }
  return contacts;
}
