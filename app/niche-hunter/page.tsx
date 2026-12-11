"use client";
import { DEFAULT_COUNTRY } from "@/lib/config";

import { useState } from "react";
import { NICHE_HUNTER_CATEGORIES, type SubNiche } from "@/lib/discovery/niche-hunter";
import { COUNTRIES } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Target,
  Search,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  ArrowLeft,
  MapPin,
  Sparkles,
  Store,
} from "lucide-react";
import Link from "next/link";

interface HuntResult {
  shopifyUrl: string;
  storeName: string;
  status: "created" | "existing" | "not_shopify" | "wrong_size" | "off_niche" | "error";
  id?: string;
  snippet?: string;
  productCount?: number;
}

const COUNTRY_OPTIONS = COUNTRIES;

export default function NicheHunterPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubNiche, setSelectedSubNiche] = useState<SubNiche | null>(null);
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [limit, setLimit] = useState(8);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<HuntResult[] | null>(null);
  const [meta, setMeta] = useState<{ created: number; existing: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const category = NICHE_HUNTER_CATEGORIES.find((c) => c.label === selectedCategory);

  function reset() {
    setSelectedCategory(null);
    setSelectedSubNiche(null);
    setResults(null);
    setMeta(null);
    setError(null);
  }

  async function hunt() {
    if (!selectedCategory || !selectedSubNiche) return;
    setLoading(true);
    setResults(null);
    setError(null);
    setMeta(null);

    try {
      const res = await fetch("/api/niche-hunter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryLabel: selectedCategory,
          subNicheLabel: selectedSubNiche.label,
          country,
          limit,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Hunt failed");
      setResults(data.results || []);
      setMeta({ created: data.created, existing: data.existing, total: data.total });
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const newLeads = results?.filter((r) => r.status === "created") ?? [];
  const existingLeads = results?.filter((r) => r.status === "existing") ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">

        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Target className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Niche Hunter</h1>
            <p className="text-sm text-slate-400 mt-0.5">Find stores by specific sub-niche — not broad categories</p>
          </div>
          <Badge className="ml-auto bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs">Precision Mode</Badge>
        </div>

        {/* Explanation */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex gap-3">
          <Sparkles className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-sm text-slate-400">
            Unlike general discovery, Niche Hunter uses <span className="text-white font-medium">sub-niche-specific search terms</span> to find stores that actually specialize in what you search for — not general multi-category stores.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left panel — config */}
          <div className="lg:col-span-1 space-y-4">

            {/* Step 1: Category */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-violet-600 text-xs flex items-center justify-center font-bold text-white">1</span>
                <p className="text-sm font-semibold text-white">Pick a Category</p>
              </div>
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {NICHE_HUNTER_CATEGORIES.map((cat) => {
                  const isSmart = cat.label === "🔥 Smart Hunt";
                  return (
                    <button
                      key={cat.label}
                      onClick={() => { setSelectedCategory(cat.label); setSelectedSubNiche(null); setResults(null); }}
                      className={cn(
                        "w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all",
                        selectedCategory === cat.label
                          ? isSmart
                            ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
                            : "bg-violet-600/20 text-violet-300 border border-violet-500/20"
                          : isSmart
                            ? "text-orange-400 hover:text-orange-200 hover:bg-orange-500/10 border border-orange-500/10"
                            : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                      )}
                    >
                      <span className="text-base">{cat.icon}</span>
                      <span className="font-medium">{isSmart ? "Smart Hunt" : cat.label}</span>
                      {isSmart && <span className="ml-1 text-[10px] bg-orange-500/20 text-orange-400 px-1.5 py-0.5 rounded-full font-semibold">NEW</span>}
                      <ChevronRight className="h-3 w-3 ml-auto opacity-40" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Sub-niche */}
            {category && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-violet-600 text-xs flex items-center justify-center font-bold text-white">2</span>
                  <p className="text-sm font-semibold text-white">
                    {selectedCategory === "🔥 Smart Hunt" ? "Pick a Trend / Store Type" : "Pick Sub-niche"}
                  </p>
                </div>
                <div className="space-y-1.5">
                  {category.subNiches.map((sn) => {
                    const isSmart = selectedCategory === "🔥 Smart Hunt";
                    return (
                      <button
                        key={sn.label}
                        onClick={() => { setSelectedSubNiche(sn); setResults(null); }}
                        className={cn(
                          "w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all",
                          selectedSubNiche?.label === sn.label
                            ? isSmart
                              ? "bg-orange-500/15 text-orange-300 border border-orange-500/20"
                              : "bg-amber-500/15 text-amber-300 border border-amber-500/20"
                            : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                        )}
                      >
                        <span className="font-medium">{sn.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: Options */}
            {selectedSubNiche && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-violet-600 text-xs flex items-center justify-center font-bold text-white">3</span>
                  <p className="text-sm font-semibold text-white">Settings</p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-400 flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Country</label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
                  >
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-400">Max leads to find: <span className="text-white font-medium">{limit}</span></label>
                  <input
                    type="range"
                    min={3}
                    max={20}
                    value={limit}
                    onChange={(e) => setLimit(Number(e.target.value))}
                    className="w-full accent-violet-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-600">
                    <span>3</span><span>20</span>
                  </div>
                </div>

                <Button
                  onClick={hunt}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-semibold shadow-lg shadow-amber-500/20"
                >
                  {loading ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Hunting…</>
                  ) : (
                    <><Search className="h-4 w-4 mr-2" /> Start Hunt</>
                  )}
                </Button>
              </div>
            )}

          </div>

          {/* Right panel — results */}
          <div className="lg:col-span-2 space-y-4">

            {/* Summary pills */}
            {meta && !loading && (
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-sm px-3 py-1">
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  {meta.created} new leads added
                </Badge>
                {meta.existing > 0 && (
                  <Badge className="bg-slate-700/50 text-slate-300 border-slate-600 text-sm px-3 py-1">
                    {meta.existing} already in CRM
                  </Badge>
                )}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3 text-red-400 text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {/* Loading state */}
            {loading && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Loader2 className="h-6 w-6 text-amber-400 animate-spin" />
                </div>
                <p className="text-white font-medium">Hunting for {selectedSubNiche?.label} stores…</p>
                <p className="text-sm text-slate-500">Searching with sub-niche-specific queries, verifying Shopify & locality</p>
              </div>
            )}

            {/* Empty state before search */}
            {!loading && results === null && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-center">
                <div className="w-14 h-14 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Target className="h-7 w-7 text-amber-400" />
                </div>
                <p className="text-white font-semibold text-lg">Select a sub-niche to start</p>
                <p className="text-sm text-slate-500 max-w-xs">
                  Choose a category → sub-niche → country, then hit "Start Hunt" to find stores that actually specialize in that area.
                </p>
              </div>
            )}

            {/* New leads */}
            {newLeads.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">New Leads Found</p>
                {newLeads.map((r) => (
                  <ResultCard key={r.shopifyUrl} result={r} highlight />
                ))}
              </div>
            )}

            {/* No results */}
            {results !== null && newLeads.length === 0 && !loading && (
              <div className="bg-slate-900 border border-amber-500/20 rounded-xl p-6 flex gap-3">
                <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-medium">No new stores found</p>
                  <p className="text-sm text-slate-400 mt-1">
                    All matching stores may already be in your CRM, or this sub-niche is rare in {country}. Try a different sub-niche or country.
                  </p>
                </div>
              </div>
            )}

            {/* Existing leads (dimmed) */}
            {existingLeads.length > 0 && (
              <div className="space-y-2 opacity-50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Already in CRM</p>
                {existingLeads.map((r) => (
                  <ResultCard key={r.shopifyUrl} result={r} />
                ))}
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result, highlight }: { result: HuntResult; highlight?: boolean }) {
  return (
    <div className={cn(
      "bg-slate-900 border rounded-xl p-4 flex items-start gap-3 transition-all",
      highlight ? "border-emerald-500/20 hover:border-emerald-500/40" : "border-slate-800"
    )}>
      <div className={cn(
        "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
        highlight ? "bg-emerald-500/10" : "bg-slate-800"
      )}>
        <Store className={cn("h-4 w-4", highlight ? "text-emerald-400" : "text-slate-500")} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-white text-sm truncate">{result.storeName}</p>
          {result.status === "created" && (
            <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] py-0 shrink-0">New</Badge>
          )}
          {result.status === "existing" && (
            <Badge className="bg-slate-700/50 text-slate-400 border-slate-600 text-[10px] py-0 shrink-0">In CRM</Badge>
          )}
          {result.productCount !== undefined && (
            <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/20 text-[10px] py-0 shrink-0">
              {result.productCount} product{result.productCount !== 1 ? "s" : ""}
            </Badge>
          )}
        </div>
        <p className="text-xs text-slate-500 truncate mt-0.5">{result.shopifyUrl}</p>
        {result.snippet && (
          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{result.snippet}</p>
        )}
      </div>
      <div className="flex gap-2 shrink-0">
        {result.id && (
          <Link href={`/leads/${result.id}`}>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-slate-400 hover:text-white">
              View
            </Button>
          </Link>
        )}
        <a href={result.shopifyUrl} target="_blank" rel="noopener noreferrer">
          <Button size="sm" variant="ghost" className="h-7 px-2 text-slate-400 hover:text-white">
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </a>
      </div>
    </div>
  );
}
