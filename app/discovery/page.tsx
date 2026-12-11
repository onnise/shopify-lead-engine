"use client";
import { DEFAULT_COUNTRY } from "@/lib/config";
import { useState } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { NICHES, COUNTRIES } from "@/lib/categories";
import axios from "axios";
import { toast } from "sonner";
import {
  Search, Globe, Check, AlertCircle, Loader2, Zap, ChevronRight,
  ExternalLink, MapPin, Info, ShoppingBag, XCircle, ChevronDown,
} from "lucide-react";
import Link from "next/link";

interface DiscoveryResult {
  shopifyUrl: string;
  storeName: string;
  niche: string;
  country: string;
  status: "created" | "existing" | "not_shopify" | "error";
  id?: string;
  snippet?: string;
}

export default function DiscoveryPage() {
  const [niche, setNiche] = useState("Fashion & Apparel");
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [limit, setLimit] = useState("10");
  const [customUrls, setCustomUrls] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DiscoveryResult[]>([]);
  const [tab, setTab] = useState<"auto" | "manual">("auto");
  const [noApiKey, setNoApiKey] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [showExisting, setShowExisting] = useState(false);

  const runDiscovery = async () => {
    setLoading(true);
    setResults([]);
    setNoApiKey(false);
    setLoadingStep(tab === "auto" ? `Searching for Shopify stores in ${country}...` : "Checking URLs for Shopify...");

    try {
      const urls = customUrls.split("\n").map((u) => u.trim()).filter(Boolean);

      const res = await axios.post("/api/discovery", {
        niche,
        country,
        limit: parseInt(limit),
        customUrls: tab === "manual" ? urls : undefined,
        mode: tab,
      });

      setResults(res.data.results || []);
      setShowExisting(false); // always collapse existing on new search

      const { created, existing, notShopify } = res.data;
      if (created === 0 && existing === 0) {
        toast.info("No Shopify stores found. Try different search terms or paste URLs manually.");
      } else {
        toast.success(`${created} new leads added${existing ? `, ${existing} already in system` : ""}${notShopify ? `, ${notShopify} not Shopify` : ""}`);
      }
    } catch (err: any) {
      if (err.response?.data?.error === "SEARCH_NOT_CONFIGURED" || err.response?.data?.error === "GOOGLE_SEARCH_NOT_CONFIGURED") {
        setNoApiKey(true);
      } else {
        toast.error("Discovery failed. Please try again.");
      }
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  return (
    <div>
      <TopBar title="Lead Discovery" subtitle="Find small & mid-sized Shopify businesses in your market" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Zap className="h-4 w-4 text-violet-400" />
                  Discovery Engine
                </h3>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-1 p-1 bg-slate-800 rounded-lg">
                  {(["auto", "manual"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTab(t)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                        tab === t ? "bg-violet-600 text-white shadow" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {t === "auto" ? "🔍 Auto Search" : "📋 Paste URLs"}
                    </button>
                  ))}
                </div>

                {tab === "auto" ? (
                  <>
                    <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                      <p className="text-xs text-blue-300 flex items-start gap-2">
                        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        Uses Serper (real Google results) to find Shopify stores in the selected country. 2,500 free searches included.
                      </p>
                    </div>

                    <Select
                      label="Niche / Industry"
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      options={NICHES.map((n) => ({ value: n, label: n }))}
                    />
                    <Select
                      label="Country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      options={COUNTRIES.map((c) => ({ value: c, label: c }))}
                    />
                    <Select
                      label="Max Results"
                      value={limit}
                      onChange={(e) => setLimit(e.target.value)}
                      options={[5, 10, 15, 20].map((n) => ({ value: String(n), label: `${n} stores` }))}
                    />
                  </>
                ) : (
                  <>
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                      <p className="text-xs text-emerald-300 flex items-start gap-2">
                        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        Paste website URLs (Instagram bios, Google Maps, directories). The system will check if each one runs on Shopify.
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-medium text-slate-300">Store URLs (one per line)</label>
                      <textarea
                        value={customUrls}
                        onChange={(e) => setCustomUrls(e.target.value)}
                        placeholder={"https://store1.com\nhttps://store2.shop\nhttps://store3.com"}
                        className="w-full h-36 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 resize-none font-mono"
                      />
                      <p className="text-[11px] text-slate-500">
                        Find local businesses on Instagram, Google Maps, or local directories — paste their website URLs here
                      </p>
                    </div>

                    <Select
                      label="Assign Niche"
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      options={[{ value: "", label: "Unknown" }, ...NICHES.map((n) => ({ value: n, label: n }))]}
                    />
                  </>
                )}

                <Button className="w-full" onClick={runDiscovery} loading={loading}>
                  <Search className="h-4 w-4" />
                  {loading ? "Searching..." : "Find Shopify Stores"}
                </Button>
              </CardContent>
            </Card>

            {tab === "auto" && (
              <Card className="border-emerald-500/20 bg-emerald-500/5">
                <CardContent className="p-4 space-y-3">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Zap className="h-4 w-4 text-emerald-400" />
                    Powered by Serper.dev
                  </h4>
                  <p className="text-xs text-slate-400">Search engine is active. Add key to <code className="bg-slate-800 px-1 rounded text-violet-300">.env.local</code> if not set:</p>
                  <div className="font-mono text-[11px]">
                    <div className="bg-slate-900 rounded px-2 py-1.5 text-emerald-400">SERPER_API_KEY=your_key</div>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-500">
                    <p><a href="https://serper.dev" target="_blank" className="text-violet-400 hover:underline">serper.dev</a> → Sign up free → copy API key</p>
                    <p className="text-slate-600">Free tier: 2,500 searches</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {tab === "manual" && (
              <Card className="bg-gradient-to-br from-violet-600/10 to-indigo-600/10 border-violet-500/20">
                <CardContent className="p-4 space-y-2">
                  <h4 className="text-sm font-semibold text-white">Where to find local stores</h4>
                  {[
                    { icon: "📸", label: "Instagram", desc: `Search shop, boutique, store + ${country}` },
                    { icon: "🗺️", label: "Google Maps", desc: `Search "online store ${country}" or by city` },
                    { icon: "📘", label: "Facebook", desc: "Marketplace & business pages with websites" },
                    { icon: "🔍", label: "Google", desc: `"powered by shopify" ${country} [niche]` },
                  ].map((s) => (
                    <div key={s.label} className="flex items-start gap-2">
                      <span className="text-base">{s.icon}</span>
                      <div>
                        <p className="text-xs font-medium text-slate-200">{s.label}</p>
                        <p className="text-[11px] text-slate-500">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader className="flex flex-row items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Results</h3>
                {results.length > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="flex gap-3 text-xs">
                      <span className="text-emerald-400">{results.filter((r) => r.status === "created").length} added</span>
                      <span className="text-slate-500">{results.filter((r) => r.status === "existing").length} existing</span>
                      {results.filter((r) => r.status === "not_shopify").length > 0 && (
                        <span className="text-amber-400">{results.filter((r) => r.status === "not_shopify").length} not Shopify</span>
                      )}
                    </div>
                    <Link href="/leads">
                      <Button variant="outline" size="sm">View Leads <ChevronRight className="h-3 w-3" /></Button>
                    </Link>
                  </div>
                )}
              </CardHeader>

              {noApiKey ? (
                <div className="flex flex-col items-center justify-center py-16 px-8 gap-4 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                    <Info className="h-7 w-7 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white mb-1">Search API Not Configured</p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      Add your free Serper API key to <code className="bg-slate-800 px-1 rounded text-violet-300">.env.local</code> to enable auto-discovery.
                    </p>
                  </div>
                  <div className="text-left bg-slate-800 rounded-xl p-4 w-full max-w-sm text-xs font-mono">
                    <p className="text-emerald-400">SERPER_API_KEY=your_key</p>
                  </div>
                  <p className="text-xs text-slate-500">
                    Get a free key at <a href="https://serper.dev" target="_blank" className="text-violet-400 hover:underline">serper.dev</a> — 2,500 free searches. Or switch to <button onClick={() => setTab("manual")} className="text-violet-400 hover:underline">Paste URLs mode</button>.
                  </p>
                </div>
              ) : loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-2 border-violet-500/20 flex items-center justify-center">
                      <Loader2 className="h-8 w-8 text-violet-400 animate-spin" />
                    </div>
                    <div className="absolute inset-0 rounded-full border-2 border-violet-500/30 animate-ping" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-white">{loadingStep}</p>
                    <p className="text-xs text-slate-500 mt-1">Verifying each site for Shopify signals...</p>
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                    <ShoppingBag className="h-8 w-8 text-slate-600" />
                  </div>
                  <p className="text-sm font-medium text-slate-400">No results yet</p>
                  <p className="text-xs text-slate-600 text-center max-w-xs">
                    {tab === "auto"
                      ? "Select a niche and country, then click Find Shopify Stores"
                      : "Paste local business URLs above — collected from Instagram, Google Maps, or Facebook"}
                  </p>
                </div>
              ) : (() => {
                const newLeads = results.filter((r) => r.status === "created");
                const existingLeads = results.filter((r) => r.status === "existing");
                const otherLeads = results.filter((r) => r.status !== "created" && r.status !== "existing");

                const ResultRow = ({ r, i, dim }: { r: DiscoveryResult; i: number; dim?: boolean }) => (
                  <div key={i} className={`px-6 py-3.5 flex items-start gap-4 hover:bg-slate-800/20 transition-colors ${dim ? "opacity-50" : ""}`}>
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600 flex items-center justify-center text-sm font-bold text-slate-300 shrink-0">
                      {r.storeName[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-white">{r.storeName}</p>
                        {r.niche && <Badge variant="outline" className="text-[10px]">{r.niche}</Badge>}
                      </div>
                      <p className="text-xs text-slate-500 truncate">{r.shopifyUrl}</p>
                      {r.snippet && (
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{r.snippet}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.status === "created" && <Badge variant="success"><Check className="h-3 w-3 mr-1" />Added</Badge>}
                      {r.status === "existing" && <Badge variant="info">Already in CRM</Badge>}
                      {r.status === "not_shopify" && <Badge variant="warning"><XCircle className="h-3 w-3 mr-1" />Not Shopify</Badge>}
                      {r.status === "error" && <Badge variant="danger"><AlertCircle className="h-3 w-3 mr-1" />Error</Badge>}
                      {r.id && (
                        <Link href={`/leads/${r.id}`}>
                          <button className="text-slate-500 hover:text-violet-400 transition-colors p-1.5 rounded-lg hover:bg-slate-800">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                        </Link>
                      )}
                    </div>
                  </div>
                );

                return (
                  <div>
                    {/* ── New leads ── */}
                    {newLeads.length > 0 ? (
                      <div>
                        <div className="px-6 py-2 bg-emerald-500/5 border-b border-emerald-500/10">
                          <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                            {newLeads.length} New Lead{newLeads.length > 1 ? "s" : ""} Found
                          </p>
                        </div>
                        <div className="divide-y divide-slate-800">
                          {newLeads.map((r, i) => <ResultRow key={i} r={r} i={i} />)}
                        </div>
                      </div>
                    ) : (
                      <div className="px-6 py-4 bg-amber-500/5 border-b border-amber-500/10">
                        <p className="text-xs text-amber-300">No new leads found — all results are already in your CRM. Try a different niche or country.</p>
                      </div>
                    )}

                    {/* ── Other (not Shopify / error) ── */}
                    {otherLeads.length > 0 && (
                      <div className="divide-y divide-slate-800">
                        {otherLeads.map((r, i) => <ResultRow key={i} r={r} i={i} />)}
                      </div>
                    )}

                    {/* ── Existing leads — collapsed by default ── */}
                    {existingLeads.length > 0 && (
                      <div className="border-t border-slate-800">
                        <button
                          onClick={() => setShowExisting((v) => !v)}
                          className="w-full px-6 py-3 flex items-center justify-between hover:bg-slate-800/30 transition-colors"
                        >
                          <p className="text-xs text-slate-500 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-600 inline-block" />
                            {existingLeads.length} already in your CRM — click to {showExisting ? "hide" : "view"}
                          </p>
                          <ChevronDown className={`h-3.5 w-3.5 text-slate-600 transition-transform ${showExisting ? "rotate-180" : ""}`} />
                        </button>
                        {showExisting && (
                          <div className="divide-y divide-slate-800/50">
                            {existingLeads.map((r, i) => <ResultRow key={i} r={r} i={i} dim />)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
