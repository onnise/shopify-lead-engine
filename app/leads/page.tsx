"use client";
import { DEFAULT_COUNTRY } from "@/lib/config";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TopBar } from "@/components/shared/topbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Combobox } from "@/components/ui/combobox";
import { TagSelect } from "@/components/ui/tag-select";
import { ScoreRing } from "@/components/ui/score-ring";
import { Modal } from "@/components/ui/modal";
import { getStatusColor, getStatusLabel, formatRelativeTime } from "@/lib/utils";
import { NICHES, getSubcategories, COUNTRIES } from "@/lib/categories";
import axios from "axios";
import { toast } from "sonner";
import type { Lead } from "@/types";
import {
  Plus, Search, BarChart3, Mail, ExternalLink, Trash2, RefreshCw, CheckSquare, Square, Clock,
} from "lucide-react";
import Link from "next/link";

const STATUS_OPTIONS = [
  "ALL", "DISCOVERED", "ANALYZING", "ANALYZED", "CONTACTED",
  "RESPONDED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATING", "CLOSED_WON", "CLOSED_LOST",
];

function LeadsPageInner() {
  const searchParams = useSearchParams();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(searchParams.get("status") || "ALL");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [niche, setNiche] = useState("");
  const [addModal, setAddModal] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  const [newLead, setNewLead] = useState({ shopifyUrl: "", storeName: "", ownerEmail: "", ownerName: "", niche: "", subcategory: "", country: DEFAULT_COUNTRY, tags: [] as string[] });

  // Multi-select state
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const fetchLeads = async () => {
    setLoading(true);
    setSelected(new Set());
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (status !== "ALL") params.set("status", status);
      if (search) params.set("search", search);
      if (niche) params.set("niche", niche);
      const res = await axios.get(`/api/leads?${params}`);
      setLeads(res.data.leads);
      setTotal(res.data.total);
    } catch {
      toast.error("Failed to load leads");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, [status, niche]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchLeads(); };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post("/api/leads", newLead);
      toast.success("Lead added successfully");
      setAddModal(false);
      setNewLead({ shopifyUrl: "", storeName: "", ownerEmail: "", ownerName: "", niche: "", subcategory: "", country: DEFAULT_COUNTRY, tags: [] });
      fetchLeads();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to add lead");
    }
  };

  const handleAnalyze = async (leadId: string) => {
    setAnalyzing(leadId);
    try {
      await axios.post("/api/analysis", { leadId });
      toast.success("Analysis complete!");
      fetchLeads();
    } catch {
      toast.error("Analysis failed");
    } finally {
      setAnalyzing(null);
    }
  };

  const handleDelete = async (leadId: string) => {
    if (!confirm("Delete this lead?")) return;
    try {
      await axios.delete(`/api/leads/${leadId}`);
      toast.success("Lead deleted");
      fetchLeads();
    } catch {
      toast.error("Failed to delete lead");
    }
  };

  // Multi-select helpers
  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === leads.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(leads.map((l) => l.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} lead${selected.size > 1 ? "s" : ""}? This cannot be undone.`)) return;
    setBulkDeleting(true);
    try {
      await axios.delete("/api/leads/bulk", { data: { ids: Array.from(selected) } });
      toast.success(`${selected.size} lead${selected.size > 1 ? "s" : ""} deleted`);
      fetchLeads();
    } catch {
      toast.error("Bulk delete failed");
    } finally {
      setBulkDeleting(false);
    }
  };

  const allSelected = leads.length > 0 && selected.size === leads.length;
  const someSelected = selected.size > 0 && !allSelected;

  return (
    <div>
      <TopBar title="Leads" subtitle={`${total} stores in your pipeline`} />
      <div className="p-6 space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-0">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or URL..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-300 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500"
              />
            </div>
            <Button type="submit" variant="secondary" size="md"><Search className="h-4 w-4" /></Button>
          </form>

          <div className="w-52">
            <Combobox
              value={niche}
              onChange={setNiche}
              options={NICHES}
              placeholder="All Niches"
            />
          </div>

          <Button variant="secondary" size="md" onClick={fetchLeads}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={() => setAddModal(true)}>
            <Plus className="h-4 w-4" />
            Add Lead
          </Button>
        </div>

        {/* Status filters */}
        <div className="flex gap-2 flex-wrap">
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                status === s
                  ? "bg-violet-600/20 text-violet-300 border-violet-500/30"
                  : "bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-600 hover:text-slate-200"
              }`}
            >
              {s === "ALL" ? "All" : getStatusLabel(s)}
            </button>
          ))}
        </div>

        {/* Bulk action bar */}
        {selected.size > 0 && (
          <div className="flex items-center gap-3 px-4 py-2.5 bg-violet-600/10 border border-violet-500/30 rounded-xl">
            <span className="text-sm font-medium text-violet-300">
              {selected.size} lead{selected.size > 1 ? "s" : ""} selected
            </span>
            <div className="flex-1" />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelected(new Set())}
            >
              Deselect All
            </Button>
            <Button
              size="sm"
              onClick={handleBulkDelete}
              loading={bulkDeleting}
              className="bg-red-600 hover:bg-red-500 text-white border-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete {selected.size} Lead{selected.size > 1 ? "s" : ""}
            </Button>
          </div>
        )}

        <Card>
          {loading ? (
            <div className="divide-y divide-slate-800">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="px-6 py-4 flex items-center gap-4">
                  <div className="w-4 h-4 rounded animate-shimmer" />
                  <div className="w-10 h-10 rounded-xl animate-shimmer" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-40 rounded animate-shimmer" />
                    <div className="h-2.5 w-60 rounded animate-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : leads.length === 0 ? (
            <div className="py-16 flex flex-col items-center gap-3 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                <Search className="h-7 w-7 text-slate-600" />
              </div>
              <p className="text-sm font-medium text-slate-400">No leads found</p>
              <p className="text-xs text-slate-600 max-w-xs">
                Try adjusting your filters or{" "}
                <Link href="/discovery" className="text-violet-400 hover:underline">discover new stores</Link>
              </p>
            </div>
          ) : (
            <div>
              {/* Table header */}
              <div className="px-4 py-3 border-b border-slate-800 grid grid-cols-12 gap-3 items-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                <div className="col-span-1 flex items-center justify-center">
                  <button
                    onClick={toggleSelectAll}
                    className="text-slate-400 hover:text-violet-400 transition-colors"
                    title={allSelected ? "Deselect all" : "Select all"}
                  >
                    {allSelected ? (
                      <CheckSquare className="h-4 w-4 text-violet-400" />
                    ) : someSelected ? (
                      <CheckSquare className="h-4 w-4 text-violet-400/50" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <div className="col-span-4">Store</div>
                <div className="col-span-1">Score</div>
                <div className="col-span-2">Status</div>
                <div className="col-span-2 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Discovered
                </div>
                <div className="col-span-2 text-right">Actions</div>
              </div>

              {/* Table rows */}
              <div className="divide-y divide-slate-800/50">
                {leads.map((lead) => {
                  const score = (lead as any).analysis?.overallScore;
                  const isSelected = selected.has(lead.id);
                  return (
                    <div
                      key={lead.id}
                      className={`px-4 py-3 grid grid-cols-12 gap-3 items-center transition-colors group ${
                        isSelected ? "bg-violet-600/5 border-l-2 border-l-violet-500" : "hover:bg-slate-800/30"
                      }`}
                    >
                      {/* Checkbox */}
                      <div className="col-span-1 flex items-center justify-center">
                        <button
                          onClick={() => toggleSelect(lead.id)}
                          className="text-slate-500 hover:text-violet-400 transition-colors"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-violet-400" />
                          ) : (
                            <Square className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                          )}
                        </button>
                      </div>

                      {/* Store info */}
                      <div className="col-span-4 flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-violet-500/20 flex items-center justify-center text-sm font-bold text-violet-300 shrink-0">
                          {lead.storeName[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/leads/${lead.id}`} className="text-sm font-medium text-white hover:text-violet-300 transition-colors truncate block">
                            {lead.storeName}
                          </Link>
                          <p className="text-xs text-slate-500 truncate">{lead.shopifyUrl.replace("https://", "")}</p>
                          {lead.niche && (
                            <Badge variant="outline" className="text-[10px] mt-0.5">{lead.niche}</Badge>
                          )}
                        </div>
                      </div>

                      {/* Score */}
                      <div className="col-span-1">
                        {score !== undefined ? (
                          <ScoreRing score={score} size="sm" />
                        ) : (
                          <span className="text-xs text-slate-600">—</span>
                        )}
                      </div>

                      {/* Status */}
                      <div className="col-span-2">
                        <span className={`text-[10px] px-2 py-1 rounded-md border font-medium ${getStatusColor(lead.status)}`}>
                          {getStatusLabel(lead.status)}
                        </span>
                      </div>

                      {/* Timestamp */}
                      <div className="col-span-2">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" />
                          {formatRelativeTime(lead.discoveredAt)}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="col-span-2 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link href={`/leads/${lead.id}`}>
                          <button className="p-1.5 text-slate-400 hover:text-violet-400 hover:bg-slate-800 rounded-lg transition-colors" title="View details">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                        </Link>
                        {lead.status !== "ANALYZING" && !score && (
                          <button
                            onClick={() => handleAnalyze(lead.id)}
                            disabled={analyzing === lead.id}
                            className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
                            title="Run analysis"
                          >
                            {analyzing === lead.id ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <BarChart3 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                        <Link href={`/leads/${lead.id}#outreach`}>
                          <button className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors" title="Compose email">
                            <Mail className="h-3.5 w-3.5" />
                          </button>
                        </Link>
                        <button
                          onClick={() => handleDelete(lead.id)}
                          className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                          title="Delete lead"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add New Lead" size="lg">
        <form onSubmit={handleAdd} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Shopify Store URL *"
              value={newLead.shopifyUrl}
              onChange={(e) => setNewLead({ ...newLead, shopifyUrl: e.target.value })}
              placeholder="https://yourstore.myshopify.com"
              required
            />
            <Input
              label="Store Name *"
              value={newLead.storeName}
              onChange={(e) => setNewLead({ ...newLead, storeName: e.target.value })}
              placeholder="Awesome Store"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Owner Name"
              value={newLead.ownerName}
              onChange={(e) => setNewLead({ ...newLead, ownerName: e.target.value })}
              placeholder="Jane Smith"
            />
            <Input
              label="Owner Email"
              value={newLead.ownerEmail}
              onChange={(e) => setNewLead({ ...newLead, ownerEmail: e.target.value })}
              placeholder="jane@store.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Combobox
              label="Industry"
              value={newLead.niche}
              onChange={(v) => setNewLead({ ...newLead, niche: v, subcategory: "" })}
              options={NICHES}
              placeholder="Select industry..."
            />
            <Combobox
              label="Subcategory"
              value={newLead.subcategory}
              onChange={(v) => setNewLead({ ...newLead, subcategory: v })}
              options={getSubcategories(newLead.niche)}
              placeholder={newLead.niche ? "Select subcategory..." : "Pick industry first"}
            />
          </div>

          <Combobox
            label="Country"
            value={newLead.country}
            onChange={(v) => setNewLead({ ...newLead, country: v })}
            options={COUNTRIES}
            placeholder="Select country..."
          />

          <TagSelect
            label="Tags"
            value={newLead.tags}
            onChange={(tags) => setNewLead({ ...newLead, tags })}
          />

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" type="button" onClick={() => setAddModal(false)}>Cancel</Button>
            <Button className="flex-1" type="submit">Add Lead</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function LeadsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-400">Loading leads...</div>}>
      <LeadsPageInner />
    </Suspense>
  );
}
