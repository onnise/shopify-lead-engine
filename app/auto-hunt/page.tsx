"use client";
import { DEFAULT_COUNTRY } from "@/lib/config";

import { useRef, useState } from "react";
import Link from "next/link";
import { NICHE_HUNTER_CATEGORIES } from "@/lib/discovery/niche-hunter";
import type { StoreContacts } from "@/lib/discovery/contact";
import { cleanStoreName } from "@/lib/store-name";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Rocket, Loader2, MessageCircle, AtSign, Phone, ExternalLink, AlertCircle, Square, Download } from "lucide-react";

const CATEGORIES = NICHE_HUNTER_CATEGORIES.filter((c) => c.label !== "🔥 Smart Hunt");
const DEFAULT_SELECTED = ["Fashion & Clothing", "Beauty & Skincare", "Jewelry & Accessories"];
const HUNT_BATCH = 6; // stores per hunt call (keeps each request inside the server time limit)
const MAX_PASSES = 8; // how many times to re-sweep a category (each sweep digs one search page deeper)
const MAX_CHECKED = 90; // safety cap per category so credits can't run away

interface Qualified {
  id: string;
  name: string;
  url: string;
  cro: number;
  overall: number;
  issues: string[];
  contacts: StoreContacts;
  subNiche: string;
  message: string;
}

interface CategoryRun {
  qualified: Qualified[];
  checked: number;
  skippedCro: number;
  skippedNoContact: number;
  skippedIncomplete: number;
  status: "pending" | "running" | "done";
  note: string;
}

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

export default function AutoHuntPage() {
  const [selected, setSelected] = useState<string[]>(DEFAULT_SELECTED);
  const [target, setTarget] = useState(10);
  const [croMax, setCroMax] = useState(60);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState<Record<string, CategoryRun>>({});
  const [log, setLog] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef(false);

  function toggle(label: string) {
    setSelected((s) =>
      s.includes(label) ? s.filter((x) => x !== label) : s.length >= 3 ? s : [...s, label],
    );
  }

  function patchRun(label: string, fn: (r: CategoryRun) => CategoryRun) {
    setRuns((all) => ({ ...all, [label]: fn(all[label] ?? emptyRun()) }));
  }

  function setNote(label: string, note: string) {
    patchRun(label, (r) => ({ ...r, note }));
  }

  async function processLead(label: string, subNiche: string, lead: { id?: string; storeName: string; shopifyUrl: string }): Promise<boolean> {
    if (!lead.id) return false;
    try {
      const analysis = await postJson<{ storeName?: string; extendedSignals?: string; croScore: number; overallScore: number; findings: { title: string; severity: string }[] }>(
        "/api/analysis",
        { leadId: lead.id, skipAiIfCroAbove: croMax },
      );
      // If the product page could not be scanned, the score is unreliable (missing data is not a weak store)
      let productScanned = true;
      try {
        productScanned = JSON.parse(analysis.extendedSignals || "{}")?.scannedPages?.productPage === "scanned";
      } catch { /* keep default */ }
      if (!productScanned) {
        patchRun(label, (r) => ({ ...r, checked: r.checked + 1, skippedIncomplete: r.skippedIncomplete + 1 }));
        return false;
      }
      const lowCro = analysis.croScore <= croMax;
      if (!lowCro) {
        patchRun(label, (r) => ({ ...r, checked: r.checked + 1, skippedCro: r.skippedCro + 1 }));
        return false;
      }
      const contacts = await postJson<StoreContacts>(`/api/leads/${lead.id}/contact`);
      const hasContact = !!(contacts.whatsapp || contacts.phones.length || contacts.instagram);

      const qualifies = lowCro && hasContact;

      // Ready-to-send pitch (also lands in the Outreach Queue as a draft)
      let message = "";
      if (qualifies) {
        try {
          const out = await postJson<{ body: string }>("/api/outreach", { leadId: lead.id, emailType: "COLD" });
          message = out.body || "";
        } catch { /* message stays empty, user can generate it from the lead page */ }
      }

      patchRun(label, (r) => {
        const next = { ...r, checked: r.checked + 1 };
        if (!hasContact) next.skippedNoContact++;
        else {
          const issues = (analysis.findings || [])
            .filter((f) => f.severity === "critical" || f.severity === "high")
            .slice(0, 3)
            .map((f) => f.title);
          next.qualified = [
            ...r.qualified,
            { id: lead.id!, name: analysis.storeName || lead.storeName, url: lead.shopifyUrl, cro: analysis.croScore, overall: analysis.overallScore, issues, contacts, subNiche, message },
          ];
        }
        return next;
      });
      return qualifies;
    } catch (e) {
      setNote(label, `Skipped ${lead.storeName}: ${(e as Error).message}`);
      patchRun(label, (r) => ({ ...r, checked: r.checked + 1 }));
      return false;
    }
  }

  async function start() {
    if (!selected.length) return;
    stopRef.current = false;
    setRunning(true);
    setError(null);
    setRuns(Object.fromEntries(selected.map((l) => [l, emptyRun()])));

    const runCategory = async (label: string) => {
      patchRun(label, (r) => ({ ...r, status: "running" }));
      const cat = CATEGORIES.find((c) => c.label === label)!;
      let qualifiedCount = 0;
      let checkedCount = 0;

      // Keep sweeping the category's sub-niches until the target is met, the pool runs dry
      // (a full sweep with no new stores) or the safety cap is hit. Each sweep digs one
      // search page deeper, and every hunt skips stores already in the CRM.
      outer: for (let pass = 0; pass < MAX_PASSES; pass++) {
        let newThisPass = 0;
        for (const sn of cat.subNiches) {
          if (stopRef.current || qualifiedCount >= target || checkedCount >= MAX_CHECKED) break outer;
          setNote(label, `${sn.label}: searching ${DEFAULT_COUNTRY} (sweep ${pass + 1})…`);

          let hunt: { results: { id?: string; storeName: string; shopifyUrl: string; status: string }[] };
          try {
            hunt = await postJson("/api/niche-hunter", {
              categoryLabel: label,
              subNicheLabel: sn.label,
              country: DEFAULT_COUNTRY,
              limit: HUNT_BATCH,
              page: pass + 1,
            });
          } catch (e) {
            setNote(label, `${sn.label}: ${(e as Error).message}`);
            continue;
          }

          const fresh = hunt.results.filter((r) => r.status === "created");
          newThisPass += fresh.length;
          checkedCount += fresh.length;
          setNote(label, `${sn.label}: analysing ${fresh.length} new stores…`);

          // Analyse in parallel (3 at a time)
          for (let i = 0; i < fresh.length; i += 3) {
            if (stopRef.current) break;
            const done = await Promise.all(fresh.slice(i, i + 3).map((l) => processLead(label, sn.label, l)));
            qualifiedCount += done.filter(Boolean).length;
            if (qualifiedCount >= target) break;
          }
        }
        if (newThisPass === 0) break; // nothing new anywhere in this category
      }
      patchRun(label, (r) => ({ ...r, status: "done", note: stopRef.current ? "Stopped" : "" }));
    };

    try {
      // All selected categories run at the same time
      await Promise.all(selected.map(runCategory));
      setLog(stopRef.current ? "Stopped." : "Done.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  async function downloadExcel() {
    const categories = Object.fromEntries(Object.entries(runs).map(([label, r]) => [label, r.qualified]));
    const res = await fetch("/api/auto-hunt/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categories }),
    });
    if (!res.ok) { setError("Excel export failed"); return; }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `auto-hunt-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const totalQualified = Object.values(runs).reduce((n, r) => n + r.qualified.length, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
            <Rocket className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Auto Hunt</h1>
            <p className="text-sm text-slate-400 mt-0.5">Local stores with weak CRO and a way to contact them</p>
          </div>
          <Badge className="ml-auto bg-violet-500/10 text-violet-300 border-violet-500/20 text-xs">{DEFAULT_COUNTRY}</Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Config */}
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <p className="text-sm font-semibold">Categories <span className="text-slate-500 font-normal">(pick up to 3)</span></p>
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.label}
                    disabled={running}
                    onClick={() => toggle(c.label)}
                    className={cn(
                      "w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm border transition-all",
                      selected.includes(c.label)
                        ? "bg-violet-600/20 text-violet-300 border-violet-500/30"
                        : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border-transparent",
                    )}
                  >
                    <span>{c.icon}</span>
                    <span className="font-medium">{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Stores per category: <span className="text-white font-medium">{target}</span></label>
                <input type="range" min={3} max={15} value={target} disabled={running} onChange={(e) => setTarget(Number(e.target.value))} className="w-full accent-violet-500" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Max CRO score: <span className="text-white font-medium">{croMax}</span> <span className="text-slate-600">(lower = worse store)</span></label>
                <input type="range" min={30} max={80} value={croMax} disabled={running} onChange={(e) => setCroMax(Number(e.target.value))} className="w-full accent-violet-500" />
              </div>
              {totalQualified > 0 && (
                <Button onClick={downloadExcel} variant="outline" className="w-full border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10">
                  <Download className="h-4 w-4 mr-2" /> Download Excel ({totalQualified})
                </Button>
              )}
              {running ? (
                <Button onClick={() => { stopRef.current = true; }} variant="outline" className="w-full">
                  <Square className="h-4 w-4 mr-2" /> Stop
                </Button>
              ) : (
                <Button onClick={start} disabled={!selected.length} className="w-full bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white font-semibold">
                  <Rocket className="h-4 w-4 mr-2" /> Start Auto Hunt
                </Button>
              )}
              <p className="text-[11px] text-slate-500">
                Keep this tab open while it runs. Each category takes a few minutes and uses Serper + Groq credits. Every store found is also saved to your Leads.
              </p>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-2 space-y-4">
            {running && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3 text-sm text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-violet-400" /> Hunting all categories at once…
              </div>
            )}
            {!running && log && <p className="text-xs text-slate-500">{log}</p>}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3 text-red-400 text-sm">
                <AlertCircle className="h-4 w-4" /> {error}
              </div>
            )}

            {!Object.keys(runs).length && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
                Choose up to 3 categories and press Start. You'll get stores with weak CRO plus their WhatsApp, phone or Instagram.
              </div>
            )}

            {Object.entries(runs).map(([label, r]) => (
              <div key={label} className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{label}</p>
                  <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]">{r.qualified.length} / {target}</Badge>
                  <span className="text-[11px] text-slate-500">
                    {r.checked} checked · {r.skippedCro} CRO too good · {r.skippedNoContact} no contact info · {r.skippedIncomplete} scan incomplete
                  </span>
                  {r.status === "running" && <Loader2 className="h-3 w-3 animate-spin text-violet-400" />}
                </div>
                {r.status === "running" && r.note && <p className="text-[11px] text-violet-300/80">{r.note}</p>}
                {r.qualified.map((q) => (
                  <StoreCard key={q.id} q={q} />
                ))}
                {r.status === "done" && r.qualified.length < target && (
                  <p className="text-[11px] text-amber-400/80">
                    Only {r.qualified.length} qualified. Run again for new stores, or raise the max CRO score.
                  </p>
                )}
              </div>
            ))}
            {totalQualified > 0 && !running && (
              <p className="text-xs text-slate-500">{totalQualified} stores ready. Open a lead to generate the WhatsApp message.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function emptyRun(): CategoryRun {
  return { qualified: [], checked: 0, skippedCro: 0, skippedNoContact: 0, skippedIncomplete: 0, status: "pending", note: "" };
}

function StoreCard({ q }: { q: Qualified }) {
  const c = q.contacts;
  return (
    <div className="bg-slate-900 border border-slate-800 hover:border-violet-500/30 rounded-xl p-4 space-y-2 transition-all">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm truncate">{cleanStoreName(q.name, q.url)}</p>
          <p className="text-xs text-slate-500 truncate">{q.url}</p>
        </div>
        <Badge className="bg-red-500/10 text-red-400 border-red-500/20 text-[10px] shrink-0">CRO {q.cro}</Badge>
        <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-white shrink-0">
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
      {q.issues.length > 0 && (
        <ul className="text-xs text-slate-400 list-disc pl-4 space-y-0.5">
          {q.issues.map((i) => <li key={i}>{i}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        {c.whatsapp && (
          <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg px-2.5 py-1 hover:bg-emerald-500/20">
            <MessageCircle className="h-3.5 w-3.5" /> +{c.whatsapp}
            {c.whatsappSource === "phone" && <span className="text-emerald-400/60">(from phone)</span>}
          </a>
        )}
        {c.instagram && (
          <a href={`https://instagram.com/${c.instagram}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs bg-pink-500/10 text-pink-400 border border-pink-500/20 rounded-lg px-2.5 py-1 hover:bg-pink-500/20">
            <AtSign className="h-3.5 w-3.5" /> @{c.instagram}
          </a>
        )}
        {!c.whatsapp && c.phones[0] && (
          <span className="inline-flex items-center gap-1.5 text-xs bg-slate-800 text-slate-300 border border-slate-700 rounded-lg px-2.5 py-1">
            <Phone className="h-3.5 w-3.5" /> +{c.phones[0]}
          </span>
        )}
        <Link href={`/leads/${q.id}`} className="ml-auto text-xs text-slate-400 hover:text-white px-2 py-1">Open lead →</Link>
      </div>
    </div>
  );
}
