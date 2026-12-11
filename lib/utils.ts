import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatRelativeTime(date: string | Date) {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
}

export function formatCurrency(value: number) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-yellow-400";
  if (score >= 40) return "text-orange-400";
  return "text-red-400";
}

export function getScoreBg(score: number): string {
  if (score >= 80) return "bg-emerald-400/10 border-emerald-400/20";
  if (score >= 60) return "bg-yellow-400/10 border-yellow-400/20";
  if (score >= 40) return "bg-orange-400/10 border-orange-400/20";
  return "bg-red-400/10 border-red-400/20";
}

export function getScoreLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Needs Work";
  return "Critical";
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    DISCOVERED: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    ANALYZING: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    ANALYZED: "bg-violet-500/20 text-violet-300 border-violet-500/30",
    CONTACTED: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
    RESPONDED: "bg-teal-500/20 text-teal-300 border-teal-500/30",
    MEETING_SCHEDULED: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
    PROPOSAL_SENT: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    NEGOTIATING: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    CLOSED_WON: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    CLOSED_LOST: "bg-red-500/20 text-red-300 border-red-500/30",
  };
  return map[status] ?? "bg-slate-500/20 text-slate-300 border-slate-500/30";
}

export function getStatusLabel(status: string): string {
  return status
    .split("_")
    .map((w) => w[0] + w.slice(1).toLowerCase())
    .join(" ");
}

export function parseTags(tagsJson: string): string[] {
  try {
    return JSON.parse(tagsJson);
  } catch {
    return [];
  }
}

export function parseJson<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function extractDomain(url: string): string {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname;
  } catch {
    return url;
  }
}

export function normalizeUrl(url: string): string {
  if (!url.startsWith("http")) url = `https://${url}`;
  try {
    const u = new URL(url);
    return u.origin;
  } catch {
    return url;
  }
}

// Re-exported from categories.ts — edit categories there
export { NICHES } from "@/lib/categories";

export const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Netherlands",
  "Sweden",
  "Spain",
  "Italy",
  "Lebanon",
];
