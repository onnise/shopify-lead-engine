import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateOutreachEmail } from "@/lib/ai/openai";
import { parseJson } from "@/lib/utils";
import { incrementUsage } from "@/lib/usage";
import { Finding, Recommendation } from "@/types";
import { bestStoreName } from "@/lib/store-name";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const leadId = searchParams.get("leadId");

    const emails = await db.outreachEmail.findMany({
      where: leadId ? { leadId } : undefined,
      include: { lead: { select: { storeName: true, shopifyUrl: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(emails);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch emails" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId, emailType = "COLD", customSubject, customBody } = body;

    const lead = await db.lead.findUnique({
      where: { id: leadId },
      include: { analysis: true },
    });
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    let subject = customSubject || "";
    let emailBody = customBody || "";

    if (!customSubject && !customBody && lead.analysis) {
      const findings = parseJson<Finding[]>(lead.analysis.findings, []);
      const recommendations = parseJson<Recommendation[]>(lead.analysis.recommendations, []);

      const topFindings = findings
        .filter((f) => f.severity === "critical" || f.severity === "high")
        .slice(0, 3)
        .map((f) => f.title);

      const topRec = recommendations[0];

      await incrementUsage("usage_emails_generated");
      await incrementUsage("usage_groq_calls");
      const generated = await generateOutreachEmail({
        storeName: bestStoreName({ url: lead.shopifyUrl, storeName: lead.storeName, pageTitle: lead.analysis?.pageTitle }),
        ownerName: lead.ownerName || undefined,
        storeUrl: lead.shopifyUrl,
        niche: lead.niche || undefined,
        topFindings,
        topRecommendation: topRec?.title || "CRO optimization",
        estimatedLift: topRec?.estimatedLift || "15-30% revenue increase",
        emailType,
        overallScore: lead.analysis?.overallScore ?? null,
        croScore: lead.analysis?.croScore ?? null,
        estimatedRevenueLoss: lead.analysis?.estimatedRevenueLoss ?? null,
        facts: [
          lead.analysis?.productCount ? `the store has about ${lead.analysis.productCount} products` : "",
          lead.analysis?.loadTimeSeconds && lead.analysis.loadTimeSeconds >= 3
            ? `the homepage takes about ${lead.analysis.loadTimeSeconds.toFixed(1)} seconds to load`
            : "",
        ].filter(Boolean),
      });

      subject = generated.subject;
      emailBody = generated.body;
    }

    const email = await db.outreachEmail.create({
      data: {
        leadId,
        subject,
        body: emailBody,
        type: emailType,
        status: "DRAFT",
      },
    });

    await db.activity.create({
      data: {
        leadId,
        type: "EMAIL_DRAFTED",
        title: `${emailType.replace("_", " ")} email drafted`,
        description: subject,
      },
    });

    return NextResponse.json(email, { status: 201 });
  } catch (error) {
    console.error("POST /api/outreach error:", error);
    return NextResponse.json({ error: "Failed to create email" }, { status: 500 });
  }
}
