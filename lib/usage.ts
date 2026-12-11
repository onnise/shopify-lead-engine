import { db } from "@/lib/db";

export type UsageKey =
  | "usage_serper_searches"
  | "usage_groq_calls"
  | "usage_analyses_run"
  | "usage_emails_generated"
  | "usage_discoveries_run"
  | "usage_assistant_messages"
  | "usage_reset_date"; // ISO date string of last monthly reset

export async function incrementUsage(key: UsageKey, by = 1): Promise<void> {
  try {
    const existing = await db.settings.findUnique({ where: { key } });
    const current = existing ? parseInt(existing.value) || 0 : 0;
    await db.settings.upsert({
      where: { key },
      update: { value: String(current + by) },
      create: { key, value: String(by) },
    });
  } catch {
    // Non-blocking — never fail the main operation due to usage tracking
  }
}

export async function getUsageStats(): Promise<Record<string, number | string>> {
  try {
    const rows = await db.settings.findMany({
      where: { key: { startsWith: "usage_" } },
    });
    const map: Record<string, number | string> = {};
    for (const row of rows) {
      map[row.key] = isNaN(Number(row.value)) ? row.value : Number(row.value);
    }
    return map;
  } catch {
    return {};
  }
}
