import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  fetchStoreData,
  calculateScores,
  generateFindings,
  generateRecommendations,
  generateOpportunities,
} from "@/lib/analysis/analyzer";
import { generateAISummary, detectStoreCategory } from "@/lib/ai/openai";
import { parseJson } from "@/lib/utils";
import { incrementUsage } from "@/lib/usage";
import { bestStoreName, brandNamesFromHtml, nameMatchesDomain } from "@/lib/store-name";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { leadId, skipAiIfCroAbove } = await req.json();
    if (!leadId) return NextResponse.json({ error: "leadId is required" }, { status: 400 });

    const lead = await db.lead.findUnique({ where: { id: leadId } });
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    await db.lead.update({ where: { id: leadId }, data: { status: "ANALYZING" } });

    const storeData = await fetchStoreData(lead.shopifyUrl);

    // Repair names taken from product/collection titles ("Dark-Wash Wide-Leg Jeans" -> brand)
    let storeName = lead.storeName;
    if (!nameMatchesDomain(lead.storeName, lead.shopifyUrl)) {
      storeName = bestStoreName({
        url: lead.shopifyUrl,
        storeName: lead.storeName,
        pageTitle: storeData.title,
        brandNames: brandNamesFromHtml(storeData.html),
      });
      await db.lead.update({ where: { id: leadId }, data: { storeName } });
    }
    const scores = calculateScores(storeData);
    const findings = generateFindings(storeData);
    const recommendations = generateRecommendations(storeData, findings);
    const opportunities = generateOpportunities(storeData);

    // Auto Hunt passes a CRO cutoff: stores above it will be discarded, so skip the slow AI calls
    const skipAi = typeof skipAiIfCroAbove === "number" && scores.croScore > skipAiIfCroAbove;
    const [aiSummary, detectedCategory] = skipAi
      ? ["", { industry: "", subcategory: "", tags: [] as string[], confidence: 0 }]
      : await Promise.all([
          generateAISummary(storeName, lead.shopifyUrl, storeData, scores),
          detectStoreCategory(storeName, lead.shopifyUrl, storeData.title, storeData.metaDescription, storeData.html),
        ]);

    // Auto-update lead with detected category if not already set
    const currentTags: string[] = JSON.parse(lead.tags || "[]");
    const newTags = [...new Set([...currentTags, ...detectedCategory.tags, ...(skipAi ? [] : ["AI Detected"])])];
    await db.lead.update({
      where: { id: leadId },
      data: {
        niche: lead.niche || detectedCategory.industry,
        subcategory: lead.subcategory || detectedCategory.subcategory,
        tags: JSON.stringify(newTags),
      },
    });

    const criticalFindings = findings.filter((f) => f.severity === "critical" || f.severity === "high");
    const estimatedRevenueLoss = criticalFindings
      .filter((f) => f.estimatedRevenueLoss)
      .map((f) => f.estimatedRevenueLoss)
      .slice(0, 3)
      .join(", ");

    // Build extended signals snapshot for deep audit display
    const extendedSignals = {
      // Homepage
      hasAnnouncementBar: storeData.hasAnnouncementBar,
      hasFreeShippingBar: storeData.hasFreeShippingBar,
      hasStickyHeader: storeData.hasStickyHeader,
      hasHeroCTA: storeData.hasHeroCTA,
      hasHeroVideo: storeData.hasHeroVideo,
      hasFeaturedProducts: storeData.hasFeaturedProducts,
      hasFeaturedCollections: storeData.hasFeaturedCollections,
      hasInstagramFeed: storeData.hasInstagramFeed,
      hasTestimonialsSection: storeData.hasTestimonialsSection,
      hasBrandStory: storeData.hasBrandStory,
      // Navigation
      hasMobileMenu: storeData.hasMobileMenu,
      hasSearchBar: storeData.hasSearchBar,
      hasSearchAutocomplete: storeData.hasSearchAutocomplete,
      hasBreadcrumbs: storeData.hasBreadcrumbs,
      hasMegaMenu: storeData.hasMegaMenu,
      hasLanguageSwitcher: storeData.hasLanguageSwitcher,
      hasCurrencySwitcher: storeData.hasCurrencySwitcher,
      hasBackToTop: storeData.hasBackToTop,
      // Product Page
      hasProductReviews: storeData.hasProductReviews,
      hasStockCounter: storeData.hasStockCounter,
      hasCountdownTimer: storeData.hasCountdownTimer,
      hasProductVideo: storeData.hasProductVideo,
      hasStickyATC: storeData.hasStickyATC,
      hasSizeGuide: storeData.hasSizeGuide,
      hasPaymentIcons: storeData.hasPaymentIcons,
      hasShippingInfo: storeData.hasShippingInfo,
      hasReturnPolicyOnPage: storeData.hasReturnPolicyOnPage,
      hasProductBundles: storeData.hasProductBundles,
      hasRecentlyViewed: storeData.hasRecentlyViewed,
      hasProductUpsells: storeData.hasProductUpsells,
      hasVariantSwatches: storeData.hasVariantSwatches,
      // Trust
      hasSecureCheckoutBadge: storeData.hasSecureCheckoutBadge,
      hasMoneyBackGuarantee: storeData.hasMoneyBackGuarantee,
      hasPressFeatured: storeData.hasPressFeatured,
      hasSocialProofCounter: storeData.hasSocialProofCounter,
      hasUGC: storeData.hasUGC,
      // Email & Retention
      hasWelcomeDiscount: storeData.hasWelcomeDiscount,
      hasSMSCapture: storeData.hasSMSCapture,
      hasPushNotifications: storeData.hasPushNotifications,
      hasLoyaltyProgram: storeData.hasLoyaltyProgram,
      hasWishlist: storeData.hasWishlist,
      hasAbandonedCartRecovery: storeData.hasAbandonedCartRecovery,
      // Urgency
      hasLimitedTimeOffer: storeData.hasLimitedTimeOffer,
      hasFlashSale: storeData.hasFlashSale,
      hasLowStockWarning: storeData.hasLowStockWarning,
      // Revenue
      hasCrossSells: storeData.hasCrossSells,
      hasOrderBumps: storeData.hasOrderBumps,
      hasGiftWrapping: storeData.hasGiftWrapping,
      hasSubscription: storeData.hasSubscription,
      hasGiftCards: storeData.hasGiftCards,
      hasCompareAtPrice: storeData.hasCompareAtPrice,
      // Cart & Checkout
      hasCartDrawer: storeData.hasCartDrawer,
      hasCartUpsell: storeData.hasCartUpsell,
      hasFreeShippingProgressBar: storeData.hasFreeShippingProgressBar,
      hasExpressCheckout: storeData.hasExpressCheckout,
      hasMultiplePaymentMethods: storeData.hasMultiplePaymentMethods,
      hasCashOnDelivery: storeData.hasCashOnDelivery,
      hasInstallmentPayments: storeData.hasInstallmentPayments,
      // Tech
      hasOGTags: storeData.hasOGTags,
      hasSchemaMarkup: storeData.hasSchemaMarkup,
      hasCanonicalTags: storeData.hasCanonicalTags,
      hasWebPImages: storeData.hasWebPImages,
      hasLazyLoading: storeData.hasLazyLoading,
      hasCookieConsent: storeData.hasCookieConsent,
      hasGTM: storeData.hasGTM,
      hasFacebookPixel: storeData.hasFacebookPixel,
      hasTikTokPixel: storeData.hasTikTokPixel,
      hasGoogleAnalytics: storeData.hasGoogleAnalytics,
      // Meta
      scannedPages: {
        homepage: storeData.url,
        productPage: storeData.productPageHtml ? "scanned" : "not found",
        collectionPage: storeData.collectionPageHtml ? "scanned" : "not found",
      },
    };

    const sharedData = {
      ...scores,
      pageTitle: storeData.title,
      metaDescription: storeData.metaDescription,
      hasSSL: storeData.hasSSL,
      hasMobileMenu: storeData.hasMobileMenu,
      hasLiveChat: storeData.hasLiveChat,
      hasReviews: storeData.hasReviews,
      hasUrgency: storeData.hasUrgency,
      hasTrustBadges: storeData.hasTrustBadges,
      hasReturnPolicy: storeData.hasReturnPolicy,
      hasSearchBar: storeData.hasSearchBar,
      hasBlog: storeData.hasBlog,
      hasEmailCapture: storeData.hasEmailCapture,
      hasExitIntent: storeData.hasExitIntent,
      hasUpsells: storeData.hasUpsells,
      loadTimeSeconds: storeData.loadTimeSeconds,
      imageCount: storeData.imageCount,
      productCount: storeData.productCount,
      detectedApps: JSON.stringify(storeData.detectedApps),
      findings: JSON.stringify(findings),
      recommendations: JSON.stringify(recommendations),
      opportunities: JSON.stringify(opportunities),
      aiSummary,
      estimatedRevenueLoss,
      extendedSignals: JSON.stringify(extendedSignals),
    };

    const analysis = await db.storeAnalysis.upsert({
      where: { leadId },
      update: sharedData,
      create: { leadId, ...sharedData },
    });

    await db.lead.update({
      where: { id: leadId },
      data: { status: "ANALYZED", score: scores.overallScore },
    });
    await incrementUsage("usage_analyses_run");
    if (!skipAi) await incrementUsage("usage_groq_calls", 2); // summary + category detection

    await db.activity.create({
      data: {
        leadId,
        type: "ANALYSIS_COMPLETED",
        title: "Store analysis completed",
        description: `Overall score: ${scores.overallScore}/100 — ${findings.length} issues found`,
      },
    });

    return NextResponse.json({
      ...analysis,
      storeName,
      detectedApps: parseJson<string[]>(analysis.detectedApps, []),
      findings: parseJson(analysis.findings, []),
      recommendations: parseJson(analysis.recommendations, []),
      opportunities: parseJson(analysis.opportunities, []),
    });
  } catch (error) {
    console.error("POST /api/analysis error:", error);
    if ((error as { leadId?: string }).leadId) {
      await db.lead.update({
        where: { id: (error as { leadId: string }).leadId },
        data: { status: "DISCOVERED" },
      }).catch(() => {});
    }
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
