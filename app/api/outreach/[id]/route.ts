import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const email = await db.outreachEmail.update({
      where: { id },
      data: body,
    });

    if (body.status === "SENT") {
      await db.outreachEmail.update({
        where: { id },
        data: { sentAt: new Date() },
      });
      await db.lead.update({
        where: { id: email.leadId },
        data: { status: "CONTACTED" },
      });
      await db.activity.create({
        data: {
          leadId: email.leadId,
          type: "EMAIL_SENT",
          title: "Email sent",
          description: email.subject,
        },
      });
    }

    return NextResponse.json(email);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update email" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.outreachEmail.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete email" }, { status: 500 });
  }
}
