import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { extractStoreContacts } from "@/lib/discovery/contact";

export const maxDuration = 30;

/** Extract WhatsApp / phone / Instagram / Facebook for a lead and save to Lead.socialLinks. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const lead = await db.lead.findUnique({ where: { id } });
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    const contacts = await extractStoreContacts(lead.shopifyUrl);

    await db.lead.update({
      where: { id },
      data: { socialLinks: JSON.stringify({ ...contacts, extractedAt: new Date().toISOString() }) },
    });

    return NextResponse.json(contacts);
  } catch (error) {
    console.error("POST /api/leads/[id]/contact error:", error);
    return NextResponse.json({ error: "Contact extraction failed" }, { status: 500 });
  }
}
