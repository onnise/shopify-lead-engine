import { SENDER_NAME, SENDER_LOCATION } from "@/lib/config";
import OpenAI from "openai";
import { RawStoreData, generateFindings, generateRecommendations } from "@/lib/analysis/analyzer";
import { Finding, Recommendation } from "@/types";
import { NICHES, PREDEFINED_TAGS, getSubcategories } from "@/lib/categories";
import { cleanStoreName } from "@/lib/store-name";

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

// Groq retired llama-3.1-8b-instant (404). gpt-oss is a reasoning model: keep effort low and token limits roomy.
const MODEL = "openai/gpt-oss-120b";
const LOW_EFFORT = { reasoning_effort: "low" } as Record<string, unknown>;

export async function generateAISummary(
  storeName: string,
  url: string,
  data: RawStoreData,
  scores: {
    overallScore: number;
    croScore: number;
    uxScore: number;
    seoScore: number;
    speedScore: number;
  }
): Promise<string> {
  const findings = generateFindings(data);
  const criticalFindings = findings.filter((f) => f.severity === "critical" || f.severity === "high");

  const prompt = `You are an expert Shopify CRO consultant analyzing ${storeName} (${url}).

Store Analysis Data:
- Overall Score: ${scores.overallScore}/100
- CRO Score: ${scores.croScore}/100
- UX Score: ${scores.uxScore}/100
- SEO Score: ${scores.seoScore}/100
- Speed Score: ${scores.speedScore}/100
- Has Reviews: ${data.hasReviews}
- Has Email Capture: ${data.hasEmailCapture}
- Has Upsells: ${data.hasUpsells}
- Has Trust Badges: ${data.hasTrustBadges}
- Has Live Chat: ${data.hasLiveChat}
- Load Time: ${data.loadTimeSeconds.toFixed(1)}s
- Detected Apps: ${data.detectedApps.join(", ") || "None"}

Top Issues Found:
${criticalFindings.map((f) => `- ${f.title}: ${f.description}`).join("\n")}

Write a structured executive summary using EXACTLY this format — no extra text, no intro paragraph:

**Overall:** [1 sentence score summary, e.g. "Strong SEO but weak CRO — overall 79/100"]

**✅ What's Working:**
• [strength 1]
• [strength 2]
• [strength 3 if applicable]

**🚨 Critical Issues:**
• [issue 1 with estimated revenue impact]
• [issue 2 with estimated revenue impact]
• [issue 3 if applicable]

**💡 Top 3 Quick Wins:**
• [quick win 1 — effort: low, impact: high]
• [quick win 2]
• [quick win 3]

**💰 Revenue Opportunity:** [Total estimated monthly revenue being left on the table, e.g. "$3,000–$8,000/month"]

Be specific with store name and data. Keep each bullet under 15 words.`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      ...LOW_EFFORT,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1800,
      temperature: 0.4,
    });
    return response.choices[0]?.message?.content || "";
  } catch {
    return `${storeName} has an overall optimization score of ${scores.overallScore}/100, indicating significant opportunities for improvement. The store's CRO score of ${scores.croScore}/100 suggests conversion-critical elements like social proof and trust signals need attention. With targeted optimizations across UX, CRO, and SEO, this store could see a 20-40% increase in revenue within 60-90 days.`;
  }
}

export async function generateOutreachEmail(params: {
  storeName: string;
  ownerName?: string;
  storeUrl: string;
  niche?: string;
  topFindings: string[];
  topRecommendation: string;
  estimatedLift: string;
  emailType: "COLD" | "FOLLOW_UP_1" | "FOLLOW_UP_2" | "FOLLOW_UP_3" | "BREAKUP";
  overallScore?: number | null;
  croScore?: number | null;
  estimatedRevenueLoss?: string | null;
  /** Real facts from the scan the message may mention, e.g. "loads in 4.2s" */
  facts?: string[];
}): Promise<{ subject: string; body: string }> {
  const {
    storeName: rawStoreName, ownerName, storeUrl, niche,
    topFindings, topRecommendation, estimatedLift, emailType, facts, croScore, overallScore,
  } = params;
  // Real score from the scan (the sales-related CRO score when we have it)
  const scanScore = croScore ?? overallScore ?? null;
  // Page titles like "About us - Brand" must never reach the message
  const storeName = cleanStoreName(rawStoreName, storeUrl);

  const firstName = ownerName?.split(" ")[0] || "there";
  const g = firstName === "there" ? "Hey!" : `Hey ${firstName}!`;

  // ── Rank and translate findings into owner-friendly observations ─────────
  const ranked = rankFindings(topFindings);
  const obs = ranked.map(translateFindingToObservation);
  // Vary the pitch: pick one of the top 3 visible issues at random so stores in the
  // same niche don't all get the same "no trust badges" message.
  const primary = obs.length ? obs[Math.floor(Math.random() * Math.min(3, obs.length))] : topRecommendation;

  // ── Build the prompt per message type ────────────────────────────────────
  let systemPrompt = "";
  let userPrompt = "";

  if (emailType === "COLD") {
    const scan = scanScore != null;
    systemPrompt = `You write cold WhatsApp messages as ${SENDER_NAME}, a friendly freelance Shopify developer in ${SENDER_LOCATION} messaging a store owner directly. The goal is ONE thing: get a reply. Not to explain everything.

VOICE: a real person typing on their phone. Warm, direct, specific. Short sentences. Never corporate, never salesy, never "agency".

STRUCTURE (exactly 3 short paragraphs separated by blank lines):
1. Start with exactly: "${g} I'm ${SENDER_NAME}, a Shopify developer here in ${SENDER_LOCATION} 👋" then continue the same paragraph with ONE sentence ${scan ? `saying you ran a full scan on ${storeName} and it scored *${scanScore}/100* on turning visitors into buyers (use exactly "${scanScore}/100", never a percentage)` : `saying you were looking at ${storeName}`}.
2. ${scan ? "Say that one of the problems is" : "Say you noticed"} the PRIMARY ISSUE you are given, in plain words from the shopper's point of view. Wrap the key phrase in *single asterisks* (WhatsApp bold). Then add that this is probably affecting their sales (hedged, honest, no numbers).
3. One easy closing question: you wrote down 3 quick fixes for ${storeName} and ask if they would be open to a quick 10-minute Google Meet so you can walk them through the fixes. Do NOT offer to send the fixes in writing or on WhatsApp; the goal is the call.

HARD RULES:
- 45–85 words in total. Shorter is better.
- Talk about ONLY the PRIMARY ISSUE as the problem. Never list other problems.
- The ONLY number you may write is ${scan ? `the scan score "${scanScore}/100"` : "none"} and the "3" in "3 quick fixes" and the "10" in "10-minute". No percentages, revenue figures, or invented statistics.
- Never invent details: no specific badges, apps, products, brands, colours or page names unless they appear in the PRIMARY ISSUE or FACTS below. If unsure, stay general.
- Plain words only. Never use: CRO, UX, AOV, conversion rate, conversions, optimize, optimization, KPI, funnel, "increase your sales", "boost", "revamp", "game changer", "I hope you're well", "I came across", "room for improvement", "I noticed your website".
- No guarantees. Never "you're losing thousands".
- Bold with ONE asterisk each side only (*like this*), never two. At most 2 bold phrases.
- No bullet points, headings or hashtags. Exactly one 👋 and no other emoji.
- Friendly and curious, never critical or insulting about the store.
- Return ONLY the message text. No quotes, no explanation, no alternatives.

EXAMPLES OF THE QUALITY AND TONE (never copy them, write fresh for this store):

Hey Sara! I'm ${SENDER_NAME}, a Shopify developer here in ${SENDER_LOCATION} 👋 I ran a full scan on Lumi Beauty and it scored *54/100* on turning visitors into buyers.

One of the problems is that there are *no customer reviews on the product pages*, so first-time shoppers hesitate, and that's probably affecting your sales.

I wrote down 3 quick fixes for Lumi Beauty, would you be open to a quick 10-minute Google Meet so I can walk you through them?

---

Hey! I'm ${SENDER_NAME}, a Shopify developer here in ${SENDER_LOCATION} 👋 I ran a full scan on Noor Abayas and it scored *48/100* on turning visitors into buyers.

One of the problems is that on mobile *the Add to Cart button scrolls out of view*, so shoppers have to scroll back up to buy, and some won't. That's probably affecting your sales.

I put together 3 quick fixes for Noor Abayas, are you free for a quick 10-minute Google Meet this week so I can show you?`;

    userPrompt = `STORE: ${storeName} (${storeUrl})
NICHE: ${niche || "ecommerce"}
OWNER FIRST NAME: ${firstName === "there" ? "(unknown, so just say Hey!)" : firstName}
${scan ? `SCAN SCORE: ${scanScore}/100\n` : ""}
PRIMARY ISSUE (the only problem to mention): ${primary}
${facts?.length ? `\nFACTS (optional, only if natural, never add others): ${facts.join("; ")}\n` : ""}
Write the message now.`;

  } else if (emailType === "FOLLOW_UP_1") {
    systemPrompt = `Write a short 3-day WhatsApp follow-up message from ${SENDER_NAME} (freelance Shopify developer).
- Friendly, not pushy.
- Reference ${storeName} specifically.
- Mention ONE new observation not in the cold message — something specific and visible.
- End with a light CTA like "Did you get a chance to check my message? 👀"
- Max 60 words. Plain text. No subject line. No bullet points.`;

    userPrompt = `Store: ${storeName}
Additional findings to pick ONE from:
${obs.slice(1).map((o, i) => `${i + 1}. ${o}`).join("\n") || obs[0]}

Write the follow-up now. Return ONLY the message body.`;

  } else if (emailType === "FOLLOW_UP_2") {
    systemPrompt = `Write a short 7-day WhatsApp follow-up from ${SENDER_NAME} (freelance Shopify developer).
- Give something useful for free: share ONE specific, easy fix they could do on ${storeName} themselves, based on the finding provided, in one plain sentence.
- Then offer a quick 10-minute Google Meet to walk them through the fixes for their store.
- Do NOT invent past clients, results, or numbers. No jargon (CRO, UX, AOV, conversion).
- Friendly, no pressure, max 50 words. Plain text. Return ONLY the message body.`;

    userPrompt = `Store: ${storeName}. Niche: ${niche || "ecommerce"}.
Finding to base the tip on: ${obs[0] || topRecommendation}
Write it now.`;

  } else if (emailType === "FOLLOW_UP_3") {
    systemPrompt = `Write a short, honest final WhatsApp follow-up from ${SENDER_NAME}.
- One short paragraph, no fake scarcity, no pressure, no invented "slots left".
- Say you do not want to keep bothering them, and the offer of a quick Google Meet to walk through the fixes for their store stays open.
- End with a light line like "Just reply 'meet' and we'll set a time 🙏"
- Max 40 words. Return ONLY the message body.`;

    userPrompt = `Store: ${storeName}. Write the final follow-up now.`;

  } else {
    // BREAKUP
    return {
      subject: `Closing - ${storeName}`,
      body: `${g} No worries at all — feel free to reach out whenever the timing is right 👋`,
    };
  }

  try {
    let body = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await groq.chat.completions.create({
        model: MODEL,
        ...LOW_EFFORT,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 1000,
        temperature: attempt === 0 ? 0.85 : 0.6,
      });
      const candidate = cleanMessage(response.choices[0]?.message?.content || "");
      if (emailType !== "COLD" || isGoodColdMessage(candidate, scanScore)) {
        body = candidate;
        break;
      }
    }
    if (!body) throw new Error("no valid message");

    const subjectMap: Record<string, string> = {
      COLD: `Cold WA - ${storeName}`,
      FOLLOW_UP_1: `Follow-up 1 - ${storeName}`,
      FOLLOW_UP_2: `Follow-up 2 - ${storeName}`,
      FOLLOW_UP_3: `Follow-up 3 - ${storeName}`,
      BREAKUP: `Closing - ${storeName}`,
    };

    return { subject: subjectMap[emailType] || `WA - ${storeName}`, body };
  } catch {
    return getFallbackMessage(emailType, g, storeName, (emailType === "COLD" ? primary : obs[0]) || topRecommendation, niche, scanScore);
  }
}

/**
 * Rank findings by how impactful and owner-understandable they are.
 * Returns findings sorted best-first.
 */
function rankFindings(findings: string[]): string[] {
  const PRIORITY_KEYWORDS = [
    "trust badge", "trust indicator",        // #1 — trust = biggest conversion killer
    "urgency", "scarcity", "limited",         // #2 — urgency
    "review", "rating",                        // #3 — social proof
    "whatsapp", "buy on whatsapp",            // #4 — exits store
    "live chat",                               // #5 — pre-purchase support
    "upsell", "cross-sell", "frequently bought", // #6 — AOV
    "sticky", "add to cart",                  // #7 — mobile friction
    "image", "aspect ratio", "photo",         // #8 — visual polish
    "email", "newsletter", "popup",           // #9 — email capture
    "speed", "load", "slow",                  // #10 — speed
    "mobile", "responsive",                   // #11 — mobile
    "return", "refund", "policy",             // #12 — trust via policy
    "seo", "meta",                            // #13 — SEO
    "blog",                                   // #14 — content
  ];

  return [...findings].sort((a, b) => {
    const aLow = a.toLowerCase();
    const bLow = b.toLowerCase();
    const aIdx = PRIORITY_KEYWORDS.findIndex((kw) => aLow.includes(kw));
    const bIdx = PRIORITY_KEYWORDS.findIndex((kw) => bLow.includes(kw));
    const aRank = aIdx === -1 ? 999 : aIdx;
    const bRank = bIdx === -1 ? 999 : bIdx;
    return aRank - bRank;
  });
}

/**
 * Translate a raw technical finding into a plain observation from the
 * shopper's point of view (what a real customer sees or feels).
 */
function translateFindingToObservation(finding: string): string {
  const f = finding.toLowerCase();

  if (f.includes("trust badge") || f.includes("trust indicator") || f.includes("security signal"))
    return "there are no trust signals near the Add to Cart button (secure payment, guarantee, easy returns), so a first-time buyer has nothing to reassure them before paying";
  if (f.includes("urgency") || f.includes("scarcity") || f.includes("limited stock") || f.includes("limited time"))
    return "nothing gives shoppers a reason to buy today rather than 'later', and 'later' usually means never";
  if ((f.includes("whatsapp") && (f.includes("buy") || f.includes("order"))) || f.includes("buy on whatsapp"))
    return "the Buy on WhatsApp option sends shoppers out of the store before they check out, and plenty drop off in that handoff";
  if (f.includes("cluttered") || f.includes("messy") || f.includes("complex layout") || f.includes("crowded"))
    return "the pages feel crowded, with so many products and banners competing that it's hard to know where to look first";
  if (f.includes("image") || f.includes("aspect ratio") || f.includes("photo quality") || f.includes("inconsistent image"))
    return "the product photos are different sizes and styles, which makes the store feel less polished than the products deserve";
  if (f.includes("upsell") || f.includes("cross-sell") || f.includes("frequently bought") || f.includes("you may also like"))
    return "there are no 'goes well with this' suggestions, so each customer leaves with one item when they'd happily buy two";
  if ((f.includes("sticky") && f.includes("cart")) || (f.includes("add to cart") && f.includes("mobile")))
    return "on mobile the Add to Cart button scrolls out of view, so shoppers have to scroll back up to buy";
  if (f.includes("live chat") || f.includes("chat support") || f.includes("pre-purchase support"))
    return "there's no easy way to ask a question before buying, and a customer with a doubt usually just leaves";
  if (f.includes("review") || f.includes("rating") || f.includes("social proof"))
    return "there are no customer reviews on the product pages, so new visitors have no proof that other people trust the store";
  if (f.includes("email") || f.includes("newsletter") || f.includes("popup") || f.includes("email capture"))
    return "there's no way for a visitor who isn't ready to buy to leave their email, so once they close the tab they're gone for good";
  if (f.includes("speed") || f.includes("load") || f.includes("slow"))
    return "the store takes a while to load, and many shoppers leave before the products even appear";
  if (f.includes("mobile") || f.includes("responsive"))
    return "a few things on the mobile version are awkward to use, and most shoppers browse on their phone";
  if (f.includes("return") || f.includes("refund") || f.includes("policy"))
    return "the return policy is hard to find, and first-time buyers often want to see it before they commit";
  if (f.includes("seo") || f.includes("meta") || f.includes("search"))
    return "the page titles and descriptions aren't set up for Google, so people searching for these products are less likely to find the store";
  if (f.includes("blog") || f.includes("content"))
    return "there's no content that brings new people in from Google or gives visitors a reason to stay longer";
  if (f.includes("navigation") || f.includes("menu"))
    return "the menu has a lot of options, which makes it harder for customers to find what they came for";

  // Fallback: clean up the raw finding text
  return finding
    .replace(/estimated revenue.*$/i, "")
    .replace(/\(.*?\)/g, "")
    .replace(/critical:|high:|medium:|low:/gi, "")
    .trim();
}

/** Random hook style so messages to different stores don't all read alike. */
function pickAngle(storeName: string): string {
  const angles = [
    `say you were browsing ${storeName} on your phone like a first-time customer and something stood out.`,
    `ask a quick, curious question about one specific thing on ${storeName} (phrased as a question, not a complaint).`,
    `say you spotted one quick thing on ${storeName} that you'd want to know about if it were your store.`,
  ];
  return angles[Math.floor(Math.random() * angles.length)];
}

/** Strip wrapping quotes / labels the model sometimes adds. */
function cleanMessage(text: string): string {
  return text
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/^(message|whatsapp message)\s*:\s*/i, "")
    // WhatsApp bold is *single asterisks*; **double** shows literal stars
    .replace(/\*\*([^*\n]+)\*\*/g, "*$1*")
    .trim();
}

const BANNED_COLD = /\b(CRO|UX|AOV|conversions?|optimi[sz]\w*|KPI|funnel|boost|revamp|game.?changer)\b|conversion rate|increase your sales|hope you('| a)re|came across|room for improvement|\d+\s?%|\$\s?\d/i;

/** Cheap quality gate for the cold message; failing triggers one retry, then the fallback. */
function isGoodColdMessage(body: string, scanScore: number | null): boolean {
  if (!body || BANNED_COLD.test(body)) return false;
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words < 30 || words > 105) return false;
  if (!/anthony/i.test(body) || !/shopify developer/i.test(body) || !/meet/i.test(body)) return false;
  if (body.includes("**")) return false;
  // When we have a real score it must appear exactly as "NN/100"
  if (scanScore != null && !new RegExp(`\\b${scanScore}\\s?/\\s?100\\b`).test(body)) return false;
  const bolds = (body.match(/\*[^*\n]+\*/g) || []).length;
  return bolds >= 1 && bolds <= 3;
}

function getFallbackMessage(
  type: string,
  greeting: string,
  storeName: string,
  observation: string,
  niche?: string,
  score?: number | null,
): { subject: string; body: string } {
  const obs = observation.replace(/\.$/, "");
  const scanLine = score != null ? `I ran a full scan on ${storeName} and it scored *${score}/100* on turning visitors into buyers.` : `I was looking at ${storeName}.`;
  const problem = score != null ? "One of the problems is that" : "I noticed that";
  const coldVariants = [
    `${greeting} I'm ${SENDER_NAME}, a Shopify developer here in ${SENDER_LOCATION} 👋 ${scanLine}\n\n${problem} ${obs}, and that's probably affecting your sales.\n\nI wrote down 3 quick fixes for ${storeName}, would you be open to a quick 10-minute Google Meet so I can walk you through them?`,
    `${greeting} I'm ${SENDER_NAME}, a Shopify developer here in ${SENDER_LOCATION} 👋 ${scanLine}\n\n${problem} ${obs}. I think that's affecting your sales.\n\nI put together 3 quick fixes, are you free for a quick 10-minute Google Meet this week so I can walk you through them?`,
  ];
  const templates: Record<string, { subject: string; body: string }> = {
    COLD: {
      subject: `Cold WA - ${storeName}`,
      body: coldVariants[Math.floor(Math.random() * coldVariants.length)],
    },
    FOLLOW_UP_1: {
      subject: `Follow-up 1 - ${storeName}`,
      body: `${greeting} ${SENDER_NAME} here, just bumping my message about ${storeName}. Did you get a chance to see it? I would love to walk you through the fixes on a quick Google Meet 👀`,
    },
    FOLLOW_UP_2: {
      subject: `Follow-up 2 - ${storeName}`,
      body: `${greeting} One free tip for ${storeName}: ${obs}. Easy fix, and it makes a real difference. If you want the rest of the fixes, I can walk you through them on a quick Google Meet.`,
    },
    FOLLOW_UP_3: {
      subject: `Follow-up 3 - ${storeName}`,
      body: `${greeting} I don't want to keep bothering you, so this is my last message. The offer of a quick Google Meet to walk through the fixes for ${storeName} stays open. Just reply "meet" and we will set a time 🙏`,
    },
    BREAKUP: {
      subject: `Closing - ${storeName}`,
      body: `${greeting} No worries at all, feel free to reach out whenever the timing is right 👋`,
    },
  };
  return templates[type] || templates["COLD"];
}

export async function processAIAssistantMessage(
  message: string,
  context: {
    totalLeads: number;
    analyzedLeads: number;
    contactedLeads: number;
    closedWon: number;
    recentLeads: Array<{ storeName: string; score: number; status: string }>;
  }
): Promise<string> {
  const systemPrompt = `You are an AI assistant for a Shopify Agency OS platform. You help a freelance Shopify consultant manage their leads, analyze stores, and grow their agency.

Current Platform Data:
- Total Leads: ${context.totalLeads}
- Analyzed Leads: ${context.analyzedLeads}
- Contacted Leads: ${context.contactedLeads}
- Closed Won: ${context.closedWon}
- Recent Leads: ${context.recentLeads.map((l) => `${l.storeName} (score: ${l.score}, status: ${l.status})`).join(", ")}

You can help with:
1. Analyzing trends in the lead pipeline
2. Suggesting outreach strategies
3. Explaining analysis scores and findings
4. Recommending which leads to prioritize
5. General Shopify CRO and agency growth advice

Be concise, actionable, and data-driven. Format responses clearly with bullet points when listing items.`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      ...LOW_EFFORT,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      max_tokens: 1800,
      temperature: 0.7,
    });
    return response.choices[0]?.message?.content || "I couldn't process that request. Please try again.";
  } catch {
    return "I'm having trouble connecting to the AI service. Please check your GROQ_API_KEY in .env.local and try again.";
  }
}

export interface DetectedCategory {
  industry: string;
  subcategory: string;
  tags: string[];
  confidence: number; // 0-100
}

export async function detectStoreCategory(
  storeName: string,
  url: string,
  pageTitle: string,
  metaDescription: string,
  htmlSnippet: string
): Promise<DetectedCategory> {
  const fallback: DetectedCategory = { industry: "Other", subcategory: "Miscellaneous", tags: [], confidence: 0 };

  const allSubcatsForPrompt = NICHES.slice(0, 20).map((n) => `${n}: ${getSubcategories(n).slice(0, 4).join(", ")}`).join("\n");

  const prompt = `You are an eCommerce classification expert. Analyze the following Shopify store and return a JSON classification.

Store: ${storeName}
URL: ${url}
Page Title: ${pageTitle}
Meta Description: ${metaDescription}
HTML Snippet (first 800 chars): ${htmlSnippet.slice(0, 800)}

Available Industries (sample):
${allSubcatsForPrompt}

Available Tags: ${PREDEFINED_TAGS.slice(0, 30).join(", ")}

Return ONLY valid JSON in this exact format:
{
  "industry": "<one of the available industries>",
  "subcategory": "<specific subcategory>",
  "tags": ["<tag1>", "<tag2>"],
  "confidence": <0-100>
}

Rules:
- Pick the most specific industry that fits
- Tags should reflect the store's positioning (Luxury/Premium/Mid-Range, B2C/B2B, etc.)
- If store has Lebanese/Arabic content, add "Made in Lebanon" or "Arabic" tags
- confidence = how certain you are (0-100)`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      ...LOW_EFFORT,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 700,
      temperature: 0.2,
    });

    const raw = response.choices[0]?.message?.content || "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return fallback;

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      industry: NICHES.includes(parsed.industry) ? parsed.industry : "Other",
      subcategory: parsed.subcategory || "",
      tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 8) : [],
      confidence: typeof parsed.confidence === "number" ? Math.min(100, Math.max(0, parsed.confidence)) : 50,
    };
  } catch {
    return fallback;
  }
}
