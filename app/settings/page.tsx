"use client";
import { useState, useEffect } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Key, Database, Bell, Save, Eye, EyeOff, CheckCircle, BarChart2, RefreshCw, Search, Cpu, Mail, MessageSquare, Globe, Layers, Tag } from "lucide-react";
import { APP_VERSION, APP_VERSION_DATE, CHANGELOG } from "@/lib/version";

interface UsageData {
  usage: Record<string, number | string>;
  totals: { leads: number; analyses: number; emails: number };
}

function UsageBar({ used, limit, color }: { used: number; limit: number; color: string }) {
  const pct = Math.min(100, (used / limit) * 100);
  const danger = pct >= 90;
  const warn = pct >= 70;
  return (
    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all ${danger ? "bg-red-500" : warn ? "bg-amber-400" : color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function SettingsPage() {
  const [openaiKey, setOpenaiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [usageData, setUsageData] = useState<UsageData | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(true);

  const fetchUsage = async () => {
    setLoadingUsage(true);
    try {
      const res = await fetch("/api/usage");
      const data = await res.json();
      setUsageData(data);
    } catch {
      // ignore
    } finally {
      setLoadingUsage(false);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem("groq_api_key");
    if (stored) setOpenaiKey(stored);
    fetchUsage();
  }, []);

  const handleSave = () => {
    localStorage.setItem("groq_api_key", openaiKey);
    setSaved(true);
    toast.success("Settings saved!");
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <TopBar title="Settings" subtitle="Configure your Agency OS" />
      <div className="p-6 space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Key className="h-4 w-4 text-violet-400" />
              AI Configuration
            </h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-300">Groq API Key</label>
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Used for AI store analysis summaries, outreach email generation, and the AI assistant. Free tier: 14,400 requests/day.{" "}
                <a href="https://console.groq.com/keys" target="_blank" rel="noopener" className="text-violet-400 hover:underline">
                  Get your key →
                </a>
              </p>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <p className="text-xs text-amber-300">
                <strong>Note:</strong> Add your Groq API key to the <code className="bg-slate-800 px-1 rounded">.env.local</code> file as{" "}
                <code className="bg-slate-800 px-1 rounded">GROQ_API_KEY=gsk_...</code> for server-side use.
                The app uses <strong>Llama 3.1 8B</strong> via Groq — completely free.
              </p>
            </div>

            <Button onClick={handleSave} className={saved ? "bg-emerald-600 hover:bg-emerald-500" : ""}>
              {saved ? <CheckCircle className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {saved ? "Saved!" : "Save Settings"}
            </Button>
          </CardContent>
        </Card>

        {/* ── Usage Section ────────────────────────────────── */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <BarChart2 className="h-4 w-4 text-violet-400" />
                API Usage
              </h3>
              <button
                onClick={fetchUsage}
                disabled={loadingUsage}
                className="text-slate-400 hover:text-slate-200 disabled:opacity-50 transition-colors"
                title="Refresh"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingUsage ? "animate-spin" : ""}`} />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {loadingUsage ? (
              <div className="flex items-center justify-center py-6">
                <RefreshCw className="h-5 w-5 animate-spin text-slate-500" />
              </div>
            ) : usageData ? (
              <>
                {/* API quotas */}
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">API Quotas</p>

                  {/* Serper */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-300 flex items-center gap-1.5">
                        <Search className="h-3.5 w-3.5 text-blue-400" />
                        Serper.dev Searches
                      </span>
                      <span className="text-xs text-slate-400">
                        <span className="text-white font-medium">{usageData.usage.usage_serper_searches ?? 0}</span>
                        <span className="text-slate-600"> / 2,500 free</span>
                      </span>
                    </div>
                    <UsageBar used={Number(usageData.usage.usage_serper_searches ?? 0)} limit={2500} color="bg-blue-500" />
                    <p className="text-[11px] text-slate-600">Free tier: 2,500 searches total</p>
                  </div>

                  {/* Groq */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-300 flex items-center gap-1.5">
                        <Cpu className="h-3.5 w-3.5 text-violet-400" />
                        Groq AI Calls
                      </span>
                      <span className="text-xs text-slate-400">
                        <span className="text-white font-medium">{usageData.usage.usage_groq_calls ?? 0}</span>
                        <span className="text-slate-600"> / 14,400 / day</span>
                      </span>
                    </div>
                    <UsageBar used={Number(usageData.usage.usage_groq_calls ?? 0)} limit={14400} color="bg-violet-500" />
                    <p className="text-[11px] text-slate-600">Free tier: 14,400 requests/day on Llama 3.1 8B</p>
                  </div>
                </div>

                {/* Activity counts */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Activity</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Leads Discovered", value: usageData.totals.leads, icon: Globe, color: "text-emerald-400" },
                      { label: "Analyses Run", value: Number(usageData.usage.usage_analyses_run ?? 0), icon: Layers, color: "text-sky-400" },
                      { label: "Emails Generated", value: usageData.totals.emails, icon: Mail, color: "text-pink-400" },
                      { label: "AI Assistant Messages", value: Number(usageData.usage.usage_assistant_messages ?? 0), icon: MessageSquare, color: "text-amber-400" },
                    ].map(({ label, value, icon: Icon, color }) => (
                      <div key={label} className="flex items-start gap-2.5 p-3 bg-slate-800/60 rounded-xl border border-slate-700/40">
                        <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${color}`} />
                        <div>
                          <p className="text-lg font-bold text-white leading-none">{value.toLocaleString()}</p>
                          <p className="text-[11px] text-slate-500 mt-1">{label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-slate-600">
                  Usage counts are cumulative. Serper resets when you top up. Groq resets daily.
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">Could not load usage data.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Database className="h-4 w-4 text-violet-400" />
              Database
            </h3>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-400">
              Using SQLite for local development. Set <code className="bg-slate-800 px-1 rounded text-violet-300">DATABASE_URL</code> in your{" "}
              <code className="bg-slate-800 px-1 rounded text-violet-300">.env.local</code> to switch to PostgreSQL or another provider.
            </p>
            <div className="p-3 bg-slate-800 rounded-xl font-mono text-xs text-emerald-400">
              DATABASE_URL="file:./dev.db"
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Tag className="h-4 w-4 text-violet-400" />
                About Agency OS
              </h3>
              <span className="text-xs font-mono text-violet-400 bg-violet-400/10 border border-violet-400/20 px-2 py-0.5 rounded-full">
                v{APP_VERSION}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-400">
            <p>AI-powered Shopify Agency OS — built for Shopify freelancers and small agencies. Open source under the MIT license.</p>
            <p className="text-xs text-slate-500">Built with Next.js, Prisma, Groq (Llama 3.1), Neon PostgreSQL, Tailwind CSS.</p>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Changelog</p>
              {CHANGELOG.map((entry) => (
                <div key={entry.version} className="flex items-start gap-3 py-2 border-b border-slate-800/60 last:border-0">
                  <span className="text-[11px] font-mono text-violet-400 shrink-0 w-12">v{entry.version}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-300">{entry.note}</p>
                    <p className="text-[10px] text-slate-600 mt-0.5">{entry.date}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              {[
                { label: "Lead Discovery", desc: "Auto-discover Shopify stores" },
                { label: "CRO Analysis", desc: "AI-powered store audits" },
                { label: "Email Outreach", desc: "GPT-4 personalized emails" },
                { label: "Sales CRM", desc: "Kanban pipeline board" },
                { label: "AI Assistant", desc: "Natural language interface" },
                { label: "Campaigns", desc: "Email sequence management" },
              ].map((f) => (
                <div key={f.label} className="p-3 bg-slate-800/50 rounded-lg">
                  <p className="text-xs font-medium text-white">{f.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{f.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
