"use client";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";
import axios from "axios";
import { toast } from "sonner";
import type { PipelineStage, Lead } from "@/types";
import { DollarSign, Plus, RefreshCw, TrendingUp, ExternalLink } from "lucide-react";
import Link from "next/link";

export default function PipelinePage() {
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [moveModal, setMoveModal] = useState<{ lead: Lead; stageId: string } | null>(null);
  const [dealValue, setDealValue] = useState("");

  const fetchPipeline = () => {
    setLoading(true);
    Promise.all([
      axios.get("/api/pipeline/stages"),
      axios.get("/api/pipeline"),
    ])
      .then(([stagesRes, pipelineRes]) => setStages(pipelineRes.data))
      .catch(() => toast.error("Failed to load pipeline"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPipeline(); }, []);

  const handleMove = async (leadId: string, stageId: string) => {
    try {
      await axios.post("/api/pipeline", { leadId, stageId, dealValue: dealValue ? parseFloat(dealValue) : undefined });
      toast.success("Lead moved!");
      setMoveModal(null);
      setDealValue("");
      fetchPipeline();
    } catch {
      toast.error("Failed to move lead");
    }
  };

  const totalValue = stages.flatMap((s) => s.leads || []).reduce((sum, l) => sum + (l.dealValue || 0), 0);
  const totalLeads = stages.reduce((sum, s) => sum + (s.leads?.length || 0), 0);

  return (
    <div>
      <TopBar title="Sales Pipeline" subtitle="Kanban CRM board" />
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
            <DollarSign className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-bold text-emerald-400">{formatCurrency(totalValue)}</span>
            <span className="text-xs text-slate-400">pipeline value</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-violet-500/10 border border-violet-500/20 rounded-xl">
            <TrendingUp className="h-4 w-4 text-violet-400" />
            <span className="text-sm font-bold text-violet-400">{totalLeads}</span>
            <span className="text-xs text-slate-400">active deals</span>
          </div>
          <Button variant="secondary" size="sm" onClick={fetchPipeline}><RefreshCw className="h-4 w-4" /></Button>
        </div>

        {loading ? (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="w-64 h-96 shrink-0 rounded-xl animate-shimmer" />
            ))}
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {stages.map((stage) => (
              <div key={stage.id} className="w-72 shrink-0">
                <div className="flex items-center gap-2 mb-3 px-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: stage.color }} />
                  <span className="text-sm font-semibold text-white">{stage.name}</span>
                  <span className="ml-auto text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full">
                    {stage.leads?.length || 0}
                  </span>
                </div>

                <div className="space-y-2">
                  {stage.leads?.map((pipelineLead) => {
                    const lead = pipelineLead.lead;
                    if (!lead) return null;
                    const score = (lead as any).analysis?.overallScore;
                    return (
                      <Card key={pipelineLead.id} hover className="border-slate-800">
                        <CardContent className="p-3">
                          <div className="flex items-start gap-2">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-300 shrink-0">
                              {lead.storeName[0]?.toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <Link href={`/leads/${lead.id}`}>
                                <p className="text-xs font-semibold text-white hover:text-violet-300 transition-colors truncate">
                                  {lead.storeName}
                                </p>
                              </Link>
                              {pipelineLead.dealValue && (
                                <p className="text-xs text-emerald-400 font-medium">
                                  {formatCurrency(pipelineLead.dealValue)}
                                </p>
                              )}
                            </div>
                            {score !== undefined && <ScoreRing score={score} size="sm" />}
                          </div>
                          {pipelineLead.probability !== undefined && (
                            <div className="mt-2">
                              <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                                <span>Probability</span>
                                <span>{pipelineLead.probability}%</span>
                              </div>
                              <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full"
                                  style={{ width: `${pipelineLead.probability}%` }}
                                />
                              </div>
                            </div>
                          )}
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-[10px] text-slate-600">{formatRelativeTime(pipelineLead.movedAt)}</span>
                            <div className="flex gap-1">
                              {stages.filter((s) => s.id !== stage.id).slice(0, 2).map((nextStage) => (
                                <button
                                  key={nextStage.id}
                                  onClick={() => setMoveModal({ lead: lead as unknown as Lead, stageId: nextStage.id })}
                                  className="text-[10px] text-slate-500 hover:text-violet-400 px-1.5 py-0.5 hover:bg-slate-700 rounded transition-colors"
                                  title={`Move to ${nextStage.name}`}
                                >
                                  →
                                </button>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}

                  {(!stage.leads || stage.leads.length === 0) && (
                    <div className="border-2 border-dashed border-slate-800 rounded-xl py-6 text-center">
                      <p className="text-xs text-slate-600">No leads in this stage</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-4 border-t border-slate-800">
          <p className="text-xs text-slate-600 text-center">
            Drag leads between stages in the pipeline, or use the arrow buttons to move them. Values update in real time.
          </p>
        </div>
      </div>

      <Modal open={!!moveModal} onClose={() => setMoveModal(null)} title="Move Lead" size="sm">
        {moveModal && (
          <div className="p-6 space-y-4">
            <p className="text-sm text-slate-300">
              Move <strong className="text-white">{moveModal.lead.storeName}</strong> to{" "}
              <strong className="text-white">
                {stages.find((s) => s.id === moveModal.stageId)?.name}
              </strong>
            </p>
            <Input
              label="Deal Value ($)"
              value={dealValue}
              onChange={(e) => setDealValue(e.target.value)}
              placeholder="e.g. 2500"
              type="number"
            />
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setMoveModal(null)}>Cancel</Button>
              <Button className="flex-1" onClick={() => handleMove(moveModal.lead.id, moveModal.stageId)}>
                Move Lead
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
