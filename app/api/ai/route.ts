import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { processAIAssistantMessage } from "@/lib/ai/openai";
import { incrementUsage } from "@/lib/usage";

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();
    if (!message) return NextResponse.json({ error: "Message is required" }, { status: 400 });

    const [totalLeads, analyzedLeads, contactedLeads, closedWon, recentLeads] = await Promise.all([
      db.lead.count(),
      db.lead.count({ where: { status: { in: ["ANALYZED", "CONTACTED", "RESPONDED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATING", "CLOSED_WON"] } } }),
      db.lead.count({ where: { status: { in: ["CONTACTED", "RESPONDED", "MEETING_SCHEDULED"] } } }),
      db.lead.count({ where: { status: "CLOSED_WON" } }),
      db.lead.findMany({
        take: 10,
        orderBy: { discoveredAt: "desc" },
        select: { storeName: true, score: true, status: true },
      }),
    ]);

    await incrementUsage("usage_assistant_messages");
    await incrementUsage("usage_groq_calls");
    const response = await processAIAssistantMessage(message, {
      totalLeads,
      analyzedLeads,
      contactedLeads,
      closedWon,
      recentLeads,
    });

    return NextResponse.json({ response });
  } catch (error) {
    console.error("POST /api/ai error:", error);
    return NextResponse.json({ error: "AI request failed" }, { status: 500 });
  }
}
