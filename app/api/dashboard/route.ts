import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const [
      totalLeads,
      analyzedLeads,
      contactedLeads,
      closedWon,
      emailsSent,
      emailsReplied,
      pipelineLeads,
      recentLeads,
      statusCounts,
    ] = await Promise.all([
      db.lead.count(),
      db.lead.count({ where: { status: { in: ["ANALYZED", "CONTACTED", "RESPONDED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATING", "CLOSED_WON"] } } }),
      db.lead.count({ where: { status: { in: ["CONTACTED", "RESPONDED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATING", "CLOSED_WON"] } } }),
      db.lead.count({ where: { status: "CLOSED_WON" } }),
      db.outreachEmail.count({ where: { status: "SENT" } }),
      db.outreachEmail.count({ where: { repliedAt: { not: null } } }),
      db.pipelineLead.findMany({ select: { dealValue: true } }),
      db.lead.findMany({
        take: 8,
        orderBy: { discoveredAt: "desc" },
        include: {
          analysis: { select: { overallScore: true } },
        },
      }),
      db.lead.groupBy({ by: ["status"], _count: { status: true } }),
    ]);

    const totalPipelineValue = pipelineLeads.reduce((sum, l) => sum + (l.dealValue || 0), 0);
    const responseRate = emailsSent > 0 ? Math.round((emailsReplied / emailsSent) * 100) : 0;

    const avgScoreResult = await db.storeAnalysis.aggregate({ _avg: { overallScore: true } });
    const avgLeadScore = Math.round(avgScoreResult._avg.overallScore || 0);

    const scoreRanges = await Promise.all([
      db.storeAnalysis.count({ where: { overallScore: { gte: 80 } } }),
      db.storeAnalysis.count({ where: { overallScore: { gte: 60, lt: 80 } } }),
      db.storeAnalysis.count({ where: { overallScore: { gte: 40, lt: 60 } } }),
      db.storeAnalysis.count({ where: { overallScore: { lt: 40 } } }),
    ]);

    const scoreDistribution = [
      { range: "80–100", count: scoreRanges[0] },
      { range: "60–79", count: scoreRanges[1] },
      { range: "40–59", count: scoreRanges[2] },
      { range: "0–39", count: scoreRanges[3] },
    ];

    const now = new Date();
    const weeklyActivity = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      return {
        day: d.toLocaleDateString("en-US", { weekday: "short" }),
        date: d.toISOString().split("T")[0],
      };
    });

    const weeklyLeads = await Promise.all(
      weeklyActivity.map(({ date }) =>
        db.lead.count({
          where: {
            discoveredAt: {
              gte: new Date(date),
              lt: new Date(new Date(date).getTime() + 86400000),
            },
          },
        })
      )
    );

    const weeklyEmails = await Promise.all(
      weeklyActivity.map(({ date }) =>
        db.outreachEmail.count({
          where: {
            createdAt: {
              gte: new Date(date),
              lt: new Date(new Date(date).getTime() + 86400000),
            },
          },
        })
      )
    );

    return NextResponse.json({
      totalLeads,
      analyzedLeads,
      contactedLeads,
      closedWon,
      totalPipelineValue,
      avgLeadScore,
      emailsSent,
      responseRate,
      recentLeads,
      scoreDistribution,
      statusBreakdown: statusCounts.map((s) => ({ status: s.status, count: s._count.status })),
      weeklyActivity: weeklyActivity.map((w, i) => ({
        day: w.day,
        leads: weeklyLeads[i],
        emails: weeklyEmails[i],
      })),
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
