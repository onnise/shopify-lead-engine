import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseTags, parseJson } from "@/lib/utils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const lead = await db.lead.findUnique({
      where: { id },
      include: {
        analysis: true,
        outreachEmails: { orderBy: { createdAt: "desc" } },
        activities: { orderBy: { createdAt: "desc" }, take: 20 },
        pipelineLead: { include: { stage: true } },
      },
    });

    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    const formatted = {
      ...lead,
      tags: parseTags(lead.tags),
      analysis: lead.analysis
        ? {
            ...lead.analysis,
            detectedApps: parseJson<string[]>(lead.analysis.detectedApps, []),
            findings: parseJson(lead.analysis.findings, []),
            recommendations: parseJson(lead.analysis.recommendations, []),
            opportunities: parseJson(lead.analysis.opportunities, []),
          }
        : null,
    };

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("GET /api/leads/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch lead" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const { tags, ...rest } = body;
    const updateData: Record<string, unknown> = { ...rest };
    if (tags !== undefined) updateData.tags = JSON.stringify(tags);

    const lead = await db.lead.update({
      where: { id },
      data: updateData,
    });

    if (body.status) {
      await db.activity.create({
        data: {
          leadId: id,
          type: "STATUS_CHANGED",
          title: `Status updated to ${body.status}`,
          description: `Lead status changed to ${body.status}`,
        },
      });
    }

    return NextResponse.json({ ...lead, tags: parseTags(lead.tags) });
  } catch (error) {
    console.error("PATCH /api/leads/[id] error:", error);
    return NextResponse.json({ error: "Failed to update lead" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.lead.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/leads/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete lead" }, { status: 500 });
  }
}
