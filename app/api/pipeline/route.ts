import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseTags, parseJson } from "@/lib/utils";

export async function GET() {
  try {
    const stages = await db.pipelineStage.findMany({
      orderBy: { order: "asc" },
      include: {
        leads: {
          include: {
            lead: {
              include: {
                analysis: {
                  select: { overallScore: true, croScore: true },
                },
              },
            },
          },
          orderBy: { movedAt: "desc" },
        },
      },
    });

    const formatted = stages.map((stage) => ({
      ...stage,
      leads: stage.leads.map((pl) => ({
        ...pl,
        lead: pl.lead ? { ...pl.lead, tags: parseTags(pl.lead.tags) } : pl.lead,
      })),
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch pipeline" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId, stageId, dealValue, probability, expectedClose, notes } = body;

    const pipelineLead = await db.pipelineLead.upsert({
      where: { leadId },
      update: { stageId, dealValue, probability, expectedClose, notes, movedAt: new Date() },
      create: { leadId, stageId, dealValue, probability, expectedClose, notes },
      include: { stage: true, lead: true },
    });

    await db.activity.create({
      data: {
        leadId,
        type: "PIPELINE_MOVED",
        title: `Moved to ${pipelineLead.stage.name}`,
        description: dealValue ? `Deal value: $${dealValue}` : undefined,
      },
    });

    return NextResponse.json(pipelineLead, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update pipeline" }, { status: 500 });
  }
}
