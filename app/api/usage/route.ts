import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUsageStats } from "@/lib/usage";

export async function GET() {
  try {
    const [usageStats, leadCount, analysisCount, emailCount] = await Promise.all([
      getUsageStats(),
      db.lead.count(),
      db.storeAnalysis.count(),
      db.outreachEmail.count(),
    ]);

    return NextResponse.json({
      usage: usageStats,
      totals: {
        leads: leadCount,
        analyses: analysisCount,
        emails: emailCount,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch usage" }, { status: 500 });
  }
}
