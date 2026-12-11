"use client";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import axios from "axios";
import { toast } from "sonner";
import { formatRelativeTime, getScoreColor, getScoreLabel } from "@/lib/utils";
import { BarChart3, ExternalLink, RefreshCw, Zap } from "lucide-react";
import Link from "next/link";
import type { Lead } from "@/types";

export default function AuditsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState<string | null>(null);

  useEffect(() => {
    axios.get("/api/leads?limit=100&status=ANALYZED")
      .then((r) => setLeads(r.data.leads))
      .finally(() => setLoading(false));
  }, []);

  const handleAnalyze = async (leadId: string) => {
    setAnalyzing(leadId);
    try {
      await axios.post("/api/analysis", { leadId });
      toast.success("Analysis updated!");
      const res = await axios.get("/api/leads?limit=100&status=ANALYZED");
      setLeads(res.data.leads);
    } catch {
      toast.error("Analysis failed");
    } finally {
      setAnalyzing(null);
    }
  };

  return (
    <div>
      <TopBar title="CRO Audits" subtitle="AI-powered store analysis results" />
      <div className="p-6 space-y-4">
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-40 rounded-xl animate-shimmer" />
            ))}
          </div>
        ) : leads.length === 0 ? (
          <Card className="py-16 text-center border-dashed border-slate-700">
            <BarChart3 className="h-12 w-12 text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-400">No audits yet</p>
            <p className="text-xs text-slate-600 mt-1 mb-4 max-w-xs mx-auto">
              Go to Leads and run an analysis on a store to generate a CRO audit
            </p>
            <Link href="/leads"><Button><Zap className="h-4 w-4" />Go to Leads</Button></Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {leads.map((lead) => {
              const analysis = (lead as any).analysis;
              if (!analysis) return null;
              return (
                <Card key={lead.id} hover className="border-slate-800">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <ScoreRing score={analysis.overallScore} size="md" label="Score" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link href={`/leads/${lead.id}`}>
                              <h3 className="text-sm font-bold text-white hover:text-violet-300 transition-colors">{lead.storeName}</h3>
                            </Link>
                            <p className="text-xs text-slate-500 truncate">{lead.shopifyUrl.replace("https://", "")}</p>
                          </div>
                          <span className={`text-xs font-bold ${getScoreColor(analysis.overallScore)}`}>
                            {getScoreLabel(analysis.overallScore)}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-3">
                          {[
                            { label: "CRO", score: analysis.croScore },
                            { label: "UX", score: analysis.uxScore },
                            { label: "SEO", score: analysis.seoScore },
                          ].map((d) => (
                            <div key={d.label} className="text-center">
                              <div className={`text-sm font-bold ${getScoreColor(d.score)}`}>{d.score}</div>
                              <div className="text-[10px] text-slate-500">{d.label}</div>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <span className="text-[11px] text-slate-500">
                            {formatRelativeTime(analysis.analyzedAt)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleAnalyze(lead.id)}
                              disabled={analyzing === lead.id}
                              className="p-1.5 text-slate-500 hover:text-violet-400 hover:bg-slate-800 rounded-lg transition-colors"
                              title="Re-analyze"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${analyzing === lead.id ? "animate-spin" : ""}`} />
                            </button>
                            <Link href={`/leads/${lead.id}`}>
                              <button className="p-1.5 text-slate-500 hover:text-violet-400 hover:bg-slate-800 rounded-lg transition-colors">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
