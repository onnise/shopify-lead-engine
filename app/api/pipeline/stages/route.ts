import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const DEFAULT_STAGES = [
  { name: "New Lead", order: 1, color: "#64748b", description: "Freshly discovered leads" },
  { name: "Analyzed", order: 2, color: "#8b5cf6", description: "Store analysis completed" },
  { name: "Contacted", order: 3, color: "#06b6d4", description: "Initial outreach sent" },
  { name: "Responded", order: 4, color: "#10b981", description: "Lead replied to outreach" },
  { name: "Meeting Set", order: 5, color: "#3b82f6", description: "Discovery call scheduled" },
  { name: "Proposal Sent", order: 6, color: "#f59e0b", description: "Proposal/quote delivered" },
  { name: "Negotiating", order: 7, color: "#f97316", description: "Active negotiation" },
  { name: "Closed Won", order: 8, color: "#22c55e", description: "Deal closed successfully" },
  { name: "Closed Lost", order: 9, color: "#ef4444", description: "Deal not closed" },
];

export async function GET() {
  try {
    let stages = await db.pipelineStage.findMany({ orderBy: { order: "asc" } });

    if (stages.length === 0) {
      stages = await db.pipelineStage.createManyAndReturn({
        data: DEFAULT_STAGES,
      });
    }

    return NextResponse.json(stages);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch stages" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const stage = await db.pipelineStage.create({ data: body });
    return NextResponse.json(stage, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create stage" }, { status: 500 });
  }
}
