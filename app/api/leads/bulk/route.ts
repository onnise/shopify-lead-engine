import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function DELETE(req: NextRequest) {
  try {
    const { ids } = await req.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "ids array is required" }, { status: 400 });
    }

    // Delete related records first (cascade workaround for SQLite)
    await db.activity.deleteMany({ where: { leadId: { in: ids } } });
    await db.outreachEmail.deleteMany({ where: { leadId: { in: ids } } });
    await db.pipelineLead.deleteMany({ where: { leadId: { in: ids } } });
    await db.storeAnalysis.deleteMany({ where: { leadId: { in: ids } } });
    const { count } = await db.lead.deleteMany({ where: { id: { in: ids } } });

    return NextResponse.json({ deleted: count });
  } catch (error) {
    console.error("Bulk delete error:", error);
    return NextResponse.json({ error: "Bulk delete failed" }, { status: 500 });
  }
}
