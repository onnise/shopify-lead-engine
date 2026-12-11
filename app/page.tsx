"use client";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatRelativeTime, getStatusColor, getStatusLabel } from "@/lib/utils";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell,
} from "recharts";
import {
  Users, BarChart3, Mail, TrendingUp, Zap, ArrowUpRight, ArrowRight, Target, DollarSign,
} from "lucide-react";
import Link from "next/link";
import type { DashboardStats } from "@/types";
import axios from "axios";

const STAT_COLORS = ["#34d399", "#fbbf24", "#f97316", "#f87171"];

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/api/dashboard")
      .then((r) => setStats(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;

  const statCards = [
    {
      label: "Total Leads",
      value: stats?.totalLeads ?? 0,
      icon: Users,
      color: "text-violet-400",
      bg: "from-violet-600/10 to-violet-600/5",
      border: "border-violet-500/20",
      change: "+12%",
      href: "/leads",
    },
    {
      label: "Analyzed",
      value: stats?.analyzedLeads ?? 0,
      icon: BarChart3,
      color: "text-blue-400",
      bg: "from-blue-600/10 to-blue-600/5",
      border: "border-blue-500/20",
      change: "+8%",
      href: "/audits",
    },
    {
      label: "Avg Score",
      value: stats?.avgLeadScore ?? 0,
      icon: Target,
      color: "text-amber-400",
      bg: "from-amber-600/10 to-amber-600/5",
      border: "border-amber-500/20",
      suffix: "/100",
      href: "/audits",
    },
    {
      label: "Pipeline Value",
      value: stats?.totalPipelineValue ?? 0,
      icon: DollarSign,
      color: "text-emerald-400",
      bg: "from-emerald-600/10 to-emerald-600/5",
      border: "border-emerald-500/20",
      format: "currency",
      href: "/pipeline",
    },
    {
      label: "Emails Sent",
      value: stats?.emailsSent ?? 0,
      icon: Mail,
      color: "text-cyan-400",
      bg: "from-cyan-600/10 to-cyan-600/5",
      border: "border-cyan-500/20",
      href: "/outreach",
    },
    {
      label: "Response Rate",
      value: stats?.responseRate ?? 0,
      icon: TrendingUp,
      color: "text-pink-400",
      bg: "from-pink-600/10 to-pink-600/5",
      border: "border-pink-500/20",
      suffix: "%",
      href: "/outreach",
    },
  ];

  return (
    <div>
      <TopBar title="Dashboard" subtitle="Your agency performance overview" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {statCards.map((s) => {
            const Icon = s.icon;
            const displayValue =
              s.format === "currency" ? formatCurrency(s.value) :
              s.suffix ? `${s.value}${s.suffix}` : s.value.toLocaleString();

            return (
              <Link key={s.label} href={s.href}>
                <Card hover className={`bg-gradient-to-br ${s.bg} border ${s.border}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`p-2 rounded-lg bg-slate-900/50`}>
                        <Icon className={`h-4 w-4 ${s.color}`} />
                      </div>
                      {s.change && (
                        <span className="text-[11px] text-emerald-400 flex items-center gap-0.5">
                          <ArrowUpRight className="h-3 w-3" />
                          {s.change}
                        </span>
                      )}
                    </div>
                    <p className="text-2xl font-bold text-white">{displayValue}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Zap className="h-4 w-4 text-violet-400" />
                  Weekly Activity
                </h3>
              </CardHeader>
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={stats?.weeklyActivity}>
                    <defs>
                      <linearGradient id="leadsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="emailsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="day" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "8px" }}
                      labelStyle={{ color: "#94a3b8" }}
                    />
                    <Area type="monotone" dataKey="leads" name="Leads" stroke="#8b5cf6" fill="url(#leadsGrad)" strokeWidth={2} />
                    <Area type="monotone" dataKey="emails" name="Emails" stroke="#06b6d4" fill="url(#emailsGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-white">Score Distribution</h3>
            </CardHeader>
            <CardContent className="pt-2">
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={stats?.scoreDistribution} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="range" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "8px" }}
                  />
                  <Bar dataKey="count" name="Stores" radius={[4, 4, 0, 0]}>
                    {stats?.scoreDistribution.map((_, i) => (
                      <Cell key={i} fill={STAT_COLORS[i]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>

              <div className="mt-4 space-y-2">
                {stats?.scoreDistribution.map((d, i) => (
                  <div key={d.range} className="flex items-center gap-3 text-xs">
                    <div className="w-2 h-2 rounded-full" style={{ background: STAT_COLORS[i] }} />
                    <span className="text-slate-400 flex-1">{d.range}</span>
                    <span className="text-white font-medium">{d.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Recent Leads</h3>
              <Link href="/leads">
                <Button variant="ghost" size="sm">
                  View all <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </CardHeader>
            <div className="divide-y divide-slate-800">
              {stats?.recentLeads.slice(0, 6).map((lead) => (
                <Link key={lead.id} href={`/leads/${lead.id}`}>
                  <div className="px-6 py-3 hover:bg-slate-800/40 transition-colors flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600/30 to-indigo-600/30 border border-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-300">
                      {lead.storeName[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{lead.storeName}</p>
                      <p className="text-xs text-slate-500 truncate">{lead.shopifyUrl}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(lead as any).analysis && (
                        <ScoreRing score={(lead as any).analysis.overallScore} size="sm" />
                      )}
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getStatusColor(lead.status)}`}>
                        {getStatusLabel(lead.status)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
              {!stats?.recentLeads.length && (
                <div className="px-6 py-8 text-center text-slate-500 text-sm">
                  No leads yet. <Link href="/discovery" className="text-violet-400 hover:underline">Start discovering stores</Link>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Pipeline Status</h3>
              <Link href="/pipeline">
                <Button variant="ghost" size="sm">
                  View board <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats?.statusBreakdown.map((s) => {
                  const pct = stats.totalLeads > 0 ? Math.round((s.count / stats.totalLeads) * 100) : 0;
                  return (
                    <div key={s.status}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getStatusColor(s.status)}`}>
                          {getStatusLabel(s.status)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">{s.count}</span>
                          <span className="text-xs text-slate-600">{pct}%</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {!stats?.statusBreakdown.length && (
                  <p className="text-sm text-slate-500 text-center py-4">No pipeline data yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div>
      <TopBar title="Dashboard" subtitle="Your agency performance overview" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl animate-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 rounded-xl animate-shimmer" />
          <div className="h-72 rounded-xl animate-shimmer" />
        </div>
      </div>
    </div>
  );
}
