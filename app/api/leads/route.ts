import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseJson, parseTags } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const niche = searchParams.get("niche");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const sortBy = searchParams.get("sortBy") || "discoveredAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") where.status = status;
    if (niche) where.niche = niche;
    if (search) {
      where.OR = [
        { storeName: { contains: search } },
        { shopifyUrl: { contains: search } },
        { ownerEmail: { contains: search } },
        { ownerName: { contains: search } },
      ];
    }

    const [leads, total] = await Promise.all([
      db.lead.findMany({
        where,
        include: {
          analysis: {
            select: {
              overallScore: true,
              croScore: true,
              uxScore: true,
              seoScore: true,
              analyzedAt: true,
            },
          },
          pipelineLead: {
            include: { stage: true },
          },
          _count: { select: { outreachEmails: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.lead.count({ where }),
    ]);

    const formatted = leads.map((l) => ({
      ...l,
      tags: parseTags(l.tags),
    }));

    return NextResponse.json({ leads: formatted, total, page, limit });
  } catch (error) {
    console.error("GET /api/leads error:", error);
    return NextResponse.json({ error: "Failed to fetch leads" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { shopifyUrl, storeName, ownerEmail, ownerName, niche, subcategory, country, notes, source, tags } = body;

    if (!shopifyUrl || !storeName) {
      return NextResponse.json({ error: "shopifyUrl and storeName are required" }, { status: 400 });
    }

    const existing = await db.lead.findUnique({ where: { shopifyUrl } });
    if (existing) {
      return NextResponse.json({ error: "Lead with this URL already exists" }, { status: 409 });
    }

    const lead = await db.lead.create({
      data: {
        shopifyUrl,
        storeName,
        ownerEmail,
        ownerName,
        niche,
        subcategory,
        country,
        notes,
        source: source || "MANUAL",
        tags: JSON.stringify(tags || []),
      },
    });

    await db.activity.create({
      data: {
        leadId: lead.id,
        type: "LEAD_CREATED",
        title: "Lead added",
        description: `${storeName} was added to the system`,
      },
    });

    return NextResponse.json({ ...lead, tags: parseTags(lead.tags) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/leads error:", error);
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
  }
}
