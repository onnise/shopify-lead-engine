"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/input";
import {
  getStatusColor, getStatusLabel, formatRelativeTime, getScoreColor, formatDate,
} from "@/lib/utils";
import axios from "axios";
import { toast } from "sonner";
import type { Lead, Finding, Recommendation, OutreachEmail } from "@/types";
import {
  ArrowLeft, Globe, Mail, BarChart3, RefreshCw, CheckCircle, AlertTriangle,
  AlertCircle, Info, Zap, TrendingUp, Clock, ExternalLink, Send, Copy, Edit3, StickyNote, Save,
} from "lucide-react";
import Link from "next/link";

// Renders the structured AI summary with sections, bullets, and highlights
function AISummaryRenderer({ text }: { text: string }) {
  if (!text) return <p className="text-sm text-slate-500 italic">No summary generated yet.</p>;

  const lines = text.split("\n").filter((l) => l.trim() !== "");

  return (
    <div className="space-y-3 text-sm">
      {lines.map((line, i) => {
        const trimmed = line.trim();

        // Section headers like **✅ What's Working:**
        if (trimmed.startsWith("**") && trimmed.endsWith("**")) {
          const label = trimmed.replace(/\*\*/g, "");
          const isGood = label.includes("✅") || label.includes("Working");
          const isBad = label.includes("🚨") || label.includes("Critical");
          const isMoney = label.includes("💰");
          const isWins = label.includes("💡");
          return (
            <p key={i} className={`text-xs font-bold uppercase tracking-wider mt-4 first:mt-0 ${
              isGood ? "text-emerald-400" :
              isBad ? "text-red-400" :
              isMoney ? "text-amber-400" :
              isWins ? "text-violet-400" :
              "text-slate-300"
            }`}>
              {label}
            </p>
          );
        }

        // **Overall:** line
        if (trimmed.startsWith("**Overall:**") || trimmed.startsWith("**Overall:")) {
          const content = trimmed.replace(/\*\*Overall:\*\*\s*/, "").replace(/\*\*/g, "");
          return (
            <p key={i} className="text-slate-200 font-medium leading-relaxed">{content}</p>
          );
        }

        // Inline bold **label:** value
        if (trimmed.startsWith("**") && trimmed.includes(":**")) {
          const [boldPart, ...rest] = trimmed.split(":**");
          const label = boldPart.replace("**", "");
          const value = rest.join(":**").replace(/\*\*/g, "");
          const isMoney = label.includes("💰") || label.toLowerCase().includes("revenue");
          return (
            <p key={i} className={`leading-relaxed ${isMoney ? "text-amber-300 font-semibold" : "text-slate-300"}`}>
              <span className="font-semibold text-slate-100">{label}: </span>{value}
            </p>
          );
        }

        // Bullet points
        if (trimmed.startsWith("•") || trimmed.startsWith("-")) {
          const content = trimmed.replace(/^[•\-]\s*/, "");
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-violet-400 mt-0.5 shrink-0">•</span>
              <span className="text-slate-300 leading-relaxed">{content}</span>
            </div>
          );
        }

        // Regular text
        return <p key={i} className="text-slate-300 leading-relaxed">{trimmed}</p>;
      })}
    </div>
  );
}

const SEVERITY_CONFIG = {
  critical: { color: "text-red-400", bg: "bg-red-400/10 border-red-400/20", icon: AlertCircle },
  high: { color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/20", icon: AlertTriangle },
  medium: { color: "text-amber-400", bg: "bg-amber-400/10 border-amber-400/20", icon: AlertTriangle },
  low: { color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/20", icon: Info },
};

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [emailModal, setEmailModal] = useState(false);
  const [generatingEmail, setGeneratingEmail] = useState(false);
  const [emailType, setEmailType] = useState("COLD");
  const [generatedEmail, setGeneratedEmail] = useState<OutreachEmail | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);

  useEffect(() => {
    axios.get(`/api/leads/${id}`)
      .then((r) => { setLead(r.data); setNotes(r.data.notes || ""); })
      .catch(() => toast.error("Lead not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const saveNotes = async (value: string) => {
    setSavingNotes(true);
    try {
      await axios.patch(`/api/leads/${id}`, { notes: value });
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2000);
    } catch {
      toast.error("Failed to save notes");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      await axios.post("/api/analysis", { leadId: id });
      toast.success("Analysis complete!");
      const res = await axios.get(`/api/leads/${id}`);
      setLead(res.data);
    } catch {
      toast.error("Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateEmail = async () => {
    setGeneratingEmail(true);
    try {
      const res = await axios.post("/api/outreach", { leadId: id, emailType });
      setGeneratedEmail(res.data);
      toast.success("Email generated!");
    } catch {
      toast.error("Failed to generate email");
    } finally {
      setGeneratingEmail(false);
    }
  };

  if (loading) return (
    <div>
      <TopBar title="Loading..." />
      <div className="p-6 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-xl animate-shimmer" />
        ))}
      </div>
    </div>
  );

  if (!lead) return null;

  const analysis = lead.analysis;
  const findings = (analysis?.findings as Finding[]) || [];
  const recommendations = (analysis?.recommendations as Recommendation[]) || [];

  const dimensions = analysis ? [
    { label: "CRO", score: analysis.croScore },
    { label: "UX", score: analysis.uxScore },
    { label: "SEO", score: analysis.seoScore },
    { label: "Speed", score: analysis.speedScore },
    { label: "Branding", score: analysis.brandingScore },
    { label: "Technical", score: analysis.technicalScore },
  ] : [];

  return (
    <div>
      <TopBar title={lead.storeName} subtitle={lead.shopifyUrl} />
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <span className={`text-xs px-2 py-1 rounded-md border font-medium ${getStatusColor(lead.status)}`}>
            {getStatusLabel(lead.status)}
          </span>
          <div className="flex-1" />
          <a href={lead.shopifyUrl} target="_blank" rel="noopener" className="text-slate-400 hover:text-violet-400 transition-colors p-2 hover:bg-slate-800 rounded-lg">
            <ExternalLink className="h-4 w-4" />
          </a>
          {analysis ? (
            <Button variant="secondary" size="sm" onClick={handleAnalyze} loading={analyzing}>
              <RefreshCw className="h-4 w-4" /> Re-analyze
            </Button>
          ) : (
            <Button onClick={handleAnalyze} loading={analyzing}>
              <BarChart3 className="h-4 w-4" />
              {analyzing ? "Analyzing..." : "Run Analysis"}
            </Button>
          )}
          <Button onClick={() => setEmailModal(true)}>
            <Mail className="h-4 w-4" /> Generate Email
          </Button>
        </div>

        {analysis && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-violet-600/10 to-indigo-600/10 border-violet-500/20 flex items-center justify-center py-6">
              <ScoreRing score={analysis.overallScore} size="xl" label="Overall" />
            </Card>
            <div className="lg:col-span-3 grid grid-cols-3 sm:grid-cols-6 gap-3">
              {dimensions.map((d) => (
                <Card key={d.label} className="flex flex-col items-center justify-center py-4">
                  <ScoreRing score={d.score} size="sm" />
                  <p className="text-[11px] text-slate-400 mt-2 font-medium">{d.label}</p>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-1 border-b border-slate-800">
          {["overview", "findings", "recommendations", "emails", "activity"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium capitalize transition-all border-b-2 -mb-px ${
                activeTab === tab
                  ? "text-violet-300 border-violet-500"
                  : "text-slate-400 border-transparent hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><h3 className="text-sm font-semibold text-white">Lead Information</h3></CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: "Store URL", value: lead.shopifyUrl, link: true },
                  { label: "Owner Name", value: lead.ownerName || "—" },
                  { label: "Owner Email", value: lead.ownerEmail || "—" },
                  { label: "Niche", value: lead.niche || "—" },
                  { label: "Country", value: lead.country || "—" },
                  { label: "Source", value: lead.source || "Manual" },
                  { label: "Discovered", value: formatDate(lead.discoveredAt) },
                ].map(({ label, value, link }) => (
                  <div key={label} className="flex items-start justify-between gap-4">
                    <span className="text-xs text-slate-500 shrink-0 w-28">{label}</span>
                    {link ? (
                      <a href={value} target="_blank" rel="noopener" className="text-xs text-violet-400 hover:underline truncate">{value}</a>
                    ) : (
                      <span className="text-xs text-slate-300 text-right truncate">{value}</span>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            {analysis ? (
              <Card>
                <CardHeader><h3 className="text-sm font-semibold text-white">AI Summary</h3></CardHeader>
                <CardContent>
                  <AISummaryRenderer text={analysis.aiSummary || ""} />
                  {analysis.estimatedRevenueLoss && (
                    <div className="mt-4 p-3 bg-red-400/10 border border-red-400/20 rounded-xl">
                      <p className="text-xs text-red-300 font-medium flex items-center gap-2">
                        <TrendingUp className="h-3.5 w-3.5" />
                        Estimated monthly revenue opportunity: {analysis.estimatedRevenueLoss}
                      </p>
                    </div>
                  )}
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    {[
                      { label: "Load Time", value: analysis.loadTimeSeconds ? `${analysis.loadTimeSeconds.toFixed(1)}s` : "N/A" },
                      { label: "Images", value: analysis.imageCount ?? "N/A" },
                      { label: "Products", value: analysis.productCount ?? "N/A" },
                      { label: "Apps Detected", value: (analysis.detectedApps as string[])?.length ?? 0 },
                    ].map((item) => (
                      <div key={item.label} className="p-2 bg-slate-800/50 rounded-lg">
                        <p className="text-slate-500">{item.label}</p>
                        <p className="text-white font-medium">{item.value}</p>
                      </div>
                    ))}
                  </div>
                  {(analysis.detectedApps as string[])?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(analysis.detectedApps as string[]).map((app) => (
                        <Badge key={app} variant="outline" className="text-[10px]">{app}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="flex flex-col items-center justify-center py-12 border-dashed border-slate-700">
                <BarChart3 className="h-10 w-10 text-slate-700 mb-3" />
                <p className="text-sm font-medium text-slate-400">No analysis yet</p>
                <p className="text-xs text-slate-600 mt-1 mb-4">Run an AI analysis to see CRO insights</p>
                <Button onClick={handleAnalyze} loading={analyzing}>
                  <Zap className="h-4 w-4" /> Run Analysis
                </Button>
              </Card>
            )}
          </div>
        )}

        {/* Notes card — always visible in overview */}
        {activeTab === "overview" && (
          <Card className="mt-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <StickyNote className="h-4 w-4 text-amber-400" />
                  My Notes
                </h3>
                {savingNotes ? (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1"><RefreshCw className="h-3 w-3 animate-spin" /> Saving…</span>
                ) : notesSaved ? (
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Saved</span>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={(e) => saveNotes(e.target.value)}
                placeholder="Add your private notes here — contact attempts, conversation context, next steps, anything..."
                rows={5}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/50 resize-none leading-relaxed transition-colors"
              />
              <div className="flex justify-end mt-2">
                <button
                  onClick={() => saveNotes(notes)}
                  disabled={savingNotes}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-400 transition-colors disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save notes
                </button>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "findings" && (
          <div className="space-y-3">
            {findings.length === 0 ? (
              <Card className="py-12 text-center">
                <CheckCircle className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                <p className="text-sm text-slate-400">No findings — run an analysis first</p>
              </Card>
            ) : (
              findings.map((finding, i) => {
                const cfg = SEVERITY_CONFIG[finding.severity] || SEVERITY_CONFIG.low;
                const Icon = cfg.icon;
                return (
                  <Card key={i} className={`border ${cfg.bg}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${cfg.color}`} />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-sm font-semibold text-white">{finding.title}</h4>
                            <Badge variant={finding.severity === "critical" ? "danger" : finding.severity === "high" ? "warning" : "info"}>
                              {finding.severity}
                            </Badge>
                            <Badge variant="outline" className="text-[10px]">{finding.category}</Badge>
                          </div>
                          <p className="text-xs text-slate-300">{finding.description}</p>
                          <p className="text-xs text-slate-400 mt-2">
                            <span className="text-slate-500">Impact: </span>{finding.impact}
                          </p>
                          {finding.estimatedRevenueLoss && (
                            <p className="text-xs text-red-400 mt-1 font-medium">
                              Revenue at risk: {finding.estimatedRevenueLoss}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        )}

        {activeTab === "recommendations" && (
          <div className="space-y-3">
            {recommendations.length === 0 ? (
              <Card className="py-12 text-center">
                <p className="text-sm text-slate-400">No recommendations — run an analysis first</p>
              </Card>
            ) : (
              recommendations.map((rec, i) => (
                <Card key={i} className="border-slate-800">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                        rec.priority === 1 ? "bg-violet-600/20 text-violet-300 border border-violet-500/30" :
                        rec.priority === 2 ? "bg-blue-600/20 text-blue-300 border border-blue-500/30" :
                        "bg-slate-700 text-slate-300 border border-slate-600"
                      }`}>
                        P{rec.priority}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1.5">
                          <h4 className="text-sm font-semibold text-white">{rec.title}</h4>
                          <Badge variant="outline" className="text-[10px]">{rec.category}</Badge>
                        </div>
                        <p className="text-xs text-slate-300 mb-3">{rec.description}</p>
                        <div className="bg-slate-800/50 rounded-lg p-3 mb-3">
                          <p className="text-[11px] text-slate-500 mb-1 font-medium uppercase tracking-wide">How to Fix</p>
                          <p className="text-xs text-slate-300">{rec.howToFix}</p>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-emerald-400 font-medium">{rec.estimatedLift}</span>
                          <span className="text-slate-500">Effort: <span className={rec.effort === "low" ? "text-emerald-400" : rec.effort === "medium" ? "text-amber-400" : "text-red-400"}>{rec.effort}</span></span>
                          <span className="text-slate-500">Impact: <span className={rec.impact === "high" ? "text-emerald-400" : rec.impact === "medium" ? "text-amber-400" : "text-blue-400"}>{rec.impact}</span></span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {activeTab === "emails" && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-sm text-slate-400">{lead.outreachEmails?.length || 0} emails in sequence</p>
              <Button size="sm" onClick={() => setEmailModal(true)}>
                <Mail className="h-4 w-4" /> New Email
              </Button>
            </div>
            {lead.outreachEmails?.map((email) => (
              <Card key={email.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant={email.status === "SENT" ? "success" : "outline"}>{email.status}</Badge>
                        <Badge variant="outline" className="text-[10px]">{email.type.replace(/_/g, " ")}</Badge>
                        <span className="text-xs text-slate-500">{formatRelativeTime(email.createdAt)}</span>
                      </div>
                      <p className="text-sm font-medium text-white mb-2">{email.subject}</p>
                      <p className="text-xs text-slate-400 line-clamp-3 whitespace-pre-wrap">{email.body}</p>
                    </div>
                    <button
                      onClick={() => { navigator.clipboard.writeText(email.body); toast.success("Copied!"); }}
                      className="text-slate-500 hover:text-violet-400 p-1.5 hover:bg-slate-800 rounded-lg transition-colors shrink-0"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {!lead.outreachEmails?.length && (
              <Card className="py-12 text-center border-dashed border-slate-700">
                <Mail className="h-10 w-10 text-slate-700 mx-auto mb-3" />
                <p className="text-sm text-slate-400">No emails yet</p>
                <p className="text-xs text-slate-600 mt-1 mb-4">Generate AI-personalized outreach emails</p>
                <Button onClick={() => setEmailModal(true)}><Mail className="h-4 w-4" /> Generate First Email</Button>
              </Card>
            )}
          </div>
        )}

        {activeTab === "activity" && (
          <div className="space-y-2">
            {lead.activities?.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 py-3">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-2 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-white">{activity.title}</p>
                    <span className="text-xs text-slate-500">{formatRelativeTime(activity.createdAt)}</span>
                  </div>
                  {activity.description && <p className="text-xs text-slate-400 mt-0.5">{activity.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={emailModal} onClose={() => { setEmailModal(false); setGeneratedEmail(null); }} title="Generate Outreach Email" size="lg">
        <div className="p-6 space-y-4">
          <div className="flex gap-2 flex-wrap">
            {["COLD", "FOLLOW_UP_1", "FOLLOW_UP_2", "FOLLOW_UP_3", "BREAKUP"].map((t) => (
              <button
                key={t}
                onClick={() => setEmailType(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                  emailType === t
                    ? "bg-violet-600/20 text-violet-300 border-violet-500/30"
                    : "text-slate-400 border-slate-700 hover:border-slate-500"
                }`}
              >
                {t.replace(/_/g, " ")}
              </button>
            ))}
          </div>

          {!generatedEmail ? (
            <div className="py-8 flex flex-col items-center gap-4">
              <p className="text-sm text-slate-400 text-center">
                AI will personalize this email based on the store analysis findings for <strong className="text-white">{lead.storeName}</strong>
              </p>
              <Button onClick={handleGenerateEmail} loading={generatingEmail} className="px-8">
                <Zap className="h-4 w-4" /> Generate {emailType.replace(/_/g, " ")} Email
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Subject</label>
                <p className="mt-1 text-sm font-semibold text-white bg-slate-800 rounded-lg px-3 py-2">{generatedEmail.subject}</p>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Body</label>
                <pre className="mt-1 text-xs text-slate-300 bg-slate-800 rounded-lg p-3 whitespace-pre-wrap font-sans leading-relaxed max-h-64 overflow-y-auto">
                  {generatedEmail.body}
                </pre>
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="secondary" className="flex-1" onClick={() => setGeneratedEmail(null)}>
                  Regenerate
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => { navigator.clipboard.writeText(`Subject: ${generatedEmail.subject}\n\n${generatedEmail.body}`); toast.success("Copied to clipboard!"); }}
                >
                  <Copy className="h-4 w-4" /> Copy
                </Button>
                <Button
                  className="flex-1"
                  onClick={async () => {
                    await axios.patch(`/api/outreach/${generatedEmail.id}`, { status: "SENT", sentAt: new Date() });
                    toast.success("Marked as sent!");
                    setEmailModal(false);
                    setGeneratedEmail(null);
                    const res = await axios.get(`/api/leads/${id}`);
                    setLead(res.data);
                  }}
                >
                  <Send className="h-4 w-4" /> Mark as Sent
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
