"use client";
import { DEFAULT_COUNTRY } from "@/lib/config";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Send,
  CheckCircle2,
  Clock,
  ExternalLink,
  Trash2,
  Plus,
  MessageSquare,
  Loader2,
  Search,
  RefreshCw,
  ClipboardCopy,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  PencilLine,
  Check,
  X,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import axios from "axios";
import type { Lead } from "@/types";

// ── Types ─────────────────────────────────────────────────────────────────────
interface QueueItem {
  id: string;
  leadId: string;
  storeName: string;
  shopifyUrl: string;
  message: string;
  status: "DRAFT" | "SENT";
  createdAt: string;
  sentAt?: string | null;
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function OutreachQueuePage() {
  const [queue, setQueue]               = useState<QueueItem[]>([]);
  const [leads, setLeads]               = useState<Lead[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [addingLead, setAddingLead]     = useState<string | null>(null);
  const [markingSent, setMarkingSent]   = useState<string | null>(null);
  const [removing, setRemoving]         = useState<string | null>(null);
  const [savingMsg, setSavingMsg]       = useState<string | null>(null);

  // Panel state
  const [showAddPanel, setShowAddPanel]     = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [leadSearch, setLeadSearch]         = useState("");
  const [loadingLeads, setLoadingLeads]     = useState(false);

  // Manual add form
  const [manualForm, setManualForm] = useState({ storeName: "", shopifyUrl: "", message: "" });
  const [addingManual, setAddingManual] = useState(false);

  // ── Fetch queue ───────────────────────────────────────────────────────────
  const fetchQueue = useCallback(async () => {
    setLoadingQueue(true);
    try {
      const res = await axios.get("/api/outreach");
      const items: QueueItem[] = (res.data as any[])
        .filter((e) => e.type === "COLD")
        .map((e) => ({
          id: e.id,
          leadId: e.leadId,
          storeName: e.lead?.storeName ?? "Unknown",
          shopifyUrl: e.lead?.shopifyUrl ?? "",
          message: e.body,
          status: e.status as "DRAFT" | "SENT",
          createdAt: e.createdAt,
          sentAt: e.sentAt,
        }));
      setQueue(items);
    } catch {
      toast.error("Failed to load queue");
    } finally {
      setLoadingQueue(false);
    }
  }, []);

  // ── Fetch leads for picker ────────────────────────────────────────────────
  const fetchLeads = useCallback(async () => {
    setLoadingLeads(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (leadSearch) params.set("search", leadSearch);
      const res = await axios.get(`/api/leads?${params}`);
      setLeads(res.data.leads ?? []);
    } catch {
      toast.error("Failed to load leads");
    } finally {
      setLoadingLeads(false);
    }
  }, [leadSearch]);

  useEffect(() => { fetchQueue(); }, [fetchQueue]);
  useEffect(() => { if (showAddPanel) fetchLeads(); }, [showAddPanel, fetchLeads]);

  // ── Add lead from CRM to queue ────────────────────────────────────────────
  async function addToQueue(lead: Lead) {
    if (addingLead === lead.id) return;
    if (queue.some((q) => q.leadId === lead.id && q.status === "DRAFT")) {
      toast.info(`${lead.storeName} is already in the queue`);
      return;
    }
    setAddingLead(lead.id);
    try {
      await axios.post("/api/outreach", { leadId: lead.id, emailType: "COLD" });
      toast.success(`${lead.storeName} added — message generated`);
      await fetchQueue();
    } catch {
      toast.error(`Failed to generate message for ${lead.storeName}`);
    } finally {
      setAddingLead(null);
    }
  }

  // ── Manual add (no lead record needed) ───────────────────────────────────
  async function addManual(e: React.FormEvent) {
    e.preventDefault();
    if (!manualForm.storeName.trim() || !manualForm.message.trim()) {
      toast.error("Store name and message are required");
      return;
    }
    setAddingManual(true);
    try {
      // First create a minimal lead record, then create the outreach email
      const leadRes = await axios.post("/api/leads", {
        shopifyUrl: manualForm.shopifyUrl.trim() || `https://${manualForm.storeName.toLowerCase().replace(/\s+/g, "-")}.manual`,
        storeName: manualForm.storeName.trim(),
        country: DEFAULT_COUNTRY,
        source: "MANUAL_IMPORT",
        tags: "[]",
      });
      const leadId = leadRes.data.id;

      await axios.post("/api/outreach", {
        leadId,
        emailType: "COLD",
        customSubject: `Cold WA - ${manualForm.storeName.trim()}`,
        customBody: manualForm.message.trim(),
      });

      toast.success(`${manualForm.storeName} added to queue`);
      setManualForm({ storeName: "", shopifyUrl: "", message: "" });
      setShowManualForm(false);
      await fetchQueue();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to add manually");
    } finally {
      setAddingManual(false);
    }
  }

  // ── Mark as sent ──────────────────────────────────────────────────────────
  async function markSent(item: QueueItem) {
    if (markingSent === item.id) return;
    setMarkingSent(item.id);
    try {
      await axios.patch(`/api/outreach/${item.id}`, { status: "SENT", sentAt: new Date().toISOString() });
      toast.success(`${item.storeName} marked as sent ✅`);
      await fetchQueue();
    } catch {
      toast.error("Failed to update status");
    } finally {
      setMarkingSent(null);
    }
  }

  // ── Save edited message ───────────────────────────────────────────────────
  async function saveMessage(id: string, body: string) {
    setSavingMsg(id);
    try {
      await axios.patch(`/api/outreach/${id}`, { body });
      toast.success("Message saved");
      await fetchQueue();
    } catch {
      toast.error("Failed to save message");
    } finally {
      setSavingMsg(null);
    }
  }

  // ── Remove from queue ─────────────────────────────────────────────────────
  async function removeFromQueue(item: QueueItem) {
    if (removing === item.id) return;
    setRemoving(item.id);
    try {
      await axios.delete(`/api/outreach/${item.id}`);
      toast.success("Removed from queue");
      await fetchQueue();
    } catch {
      toast.error("Failed to remove");
    } finally {
      setRemoving(null);
    }
  }

  function copyMessage(msg: string, storeName: string) {
    navigator.clipboard.writeText(msg).then(() => toast.success(`Copied message for ${storeName}`));
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const pending        = queue.filter((q) => q.status === "DRAFT");
  const sent           = queue.filter((q) => q.status === "SENT");
  const queuedLeadIds  = new Set(pending.map((q) => q.leadId));
  const availableLeads = leads.filter((l) => !queuedLeadIds.has(l.id));

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">

        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Send className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Outreach Queue</h1>
              <p className="text-xs text-slate-400 mt-0.5">Prepare → edit → copy → send on WhatsApp → mark sent</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={fetchQueue} title="Refresh">
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
            {/* Add from CRM */}
            <Button
              size="sm"
              variant="secondary"
              onClick={() => { setShowAddPanel((v) => !v); setShowManualForm(false); }}
            >
              <Search className="h-3.5 w-3.5 mr-1" />
              From CRM
              {showAddPanel ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
            </Button>
            {/* Add manually */}
            <Button
              size="sm"
              onClick={() => { setShowManualForm((v) => !v); setShowAddPanel(false); }}
              className="bg-cyan-600 hover:bg-cyan-500 text-white"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Manually
              {showManualForm ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
            </Button>
          </div>
        </div>

        {/* ── Stats ────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Total in Queue" value={queue.length}    color="violet"  />
          <StatCard label="Pending to Send" value={pending.length} color="amber"   />
          <StatCard label="Sent Today"      value={sent.filter((s) => isToday(s.sentAt)).length} color="emerald" />
        </div>

        {/* ── Manual Add Form ───────────────────────────────────────────────── */}
        {showManualForm && (
          <div className="bg-slate-900 border border-cyan-500/20 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2">
              <PencilLine className="h-4 w-4 text-cyan-400" />
              <p className="text-sm font-semibold text-white">Add store manually</p>
              <p className="text-xs text-slate-500 ml-auto">No need to be in leads — write your own message</p>
            </div>
            <form onSubmit={addManual} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-slate-400 font-medium">Store Name *</label>
                  <input
                    value={manualForm.storeName}
                    onChange={(e) => setManualForm({ ...manualForm, storeName: e.target.value })}
                    placeholder="e.g. Hot Girl Mess"
                    required
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-400 font-medium">Website URL</label>
                  <input
                    value={manualForm.shopifyUrl}
                    onChange={(e) => setManualForm({ ...manualForm, shopifyUrl: e.target.value })}
                    placeholder="https://store.myshopify.com"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-medium">WhatsApp Message *</label>
                <textarea
                  value={manualForm.message}
                  onChange={(e) => setManualForm({ ...manualForm, message: e.target.value })}
                  placeholder={"Hey! I'm [your name] 👋 I help Shopify stores increase their sales.\n\nI was checking out [store name] and noticed..."}
                  required
                  rows={6}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 resize-none leading-relaxed"
                />
                <p className="text-[11px] text-slate-600 text-right">{manualForm.message.length} chars</p>
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => { setShowManualForm(false); setManualForm({ storeName: "", shopifyUrl: "", message: "" }); }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={addingManual}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white"
                >
                  {addingManual ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Adding…</> : <><Plus className="h-3.5 w-3.5 mr-1.5" /> Add to Queue</>}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* ── From CRM Panel ────────────────────────────────────────────────── */}
        {showAddPanel && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Pick stores from your CRM</p>
              <p className="text-xs text-slate-500">AI generates the message automatically</p>
            </div>
            <div className="px-4 pt-3 pb-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchLeads()}
                  placeholder="Search store name or URL..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-300 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
            <div className="divide-y divide-slate-800/60 max-h-80 overflow-y-auto">
              {loadingLeads ? (
                <div className="py-8 flex items-center justify-center gap-2 text-slate-500 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading leads…
                </div>
              ) : availableLeads.length === 0 ? (
                <div className="py-8 flex flex-col items-center gap-2 text-slate-500 text-sm">
                  <AlertCircle className="h-4 w-4" />
                  All leads are queued, or no leads found.
                </div>
              ) : (
                availableLeads.map((lead) => {
                  const alreadySent = queue.some((q) => q.leadId === lead.id && q.status === "SENT");
                  return (
                    <div key={lead.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-800/40 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-300 shrink-0">
                        {lead.storeName[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{lead.storeName}</p>
                        <p className="text-xs text-slate-500 truncate">{lead.shopifyUrl.replace("https://", "")}</p>
                      </div>
                      {alreadySent && (
                        <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] shrink-0">Sent</Badge>
                      )}
                      <a href={lead.shopifyUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        <button className="p-1.5 text-slate-500 hover:text-white rounded-lg hover:bg-slate-700 transition-colors">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      </a>
                      <Button
                        size="sm"
                        onClick={() => addToQueue(lead)}
                        disabled={addingLead === lead.id || alreadySent}
                        className="shrink-0 bg-cyan-600/80 hover:bg-cyan-500 text-white text-xs h-7 px-3"
                      >
                        {addingLead === lead.id ? (
                          <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Generating…</>
                        ) : alreadySent ? "Sent" : (
                          <><Plus className="h-3 w-3 mr-1" /> Add</>
                        )}
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ── Pending Queue ─────────────────────────────────────────────────── */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-white">Pending — To Send ({pending.length})</h2>
          </div>

          {loadingQueue ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
              ))}
            </div>
          ) : pending.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl py-10 flex flex-col items-center gap-2 text-center">
              <MessageSquare className="h-6 w-6 text-slate-600" />
              <p className="text-sm text-slate-500">Queue is empty.</p>
              <p className="text-xs text-slate-600">Use "Add Manually" to write your own message, or "From CRM" to pull from your leads.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pending.map((item) => (
                <QueueCard
                  key={item.id}
                  item={item}
                  onMarkSent={() => markSent(item)}
                  onRemove={() => removeFromQueue(item)}
                  onCopy={() => copyMessage(item.message, item.storeName)}
                  onSaveMessage={(body) => saveMessage(item.id, body)}
                  markingSent={markingSent === item.id}
                  removing={removing === item.id}
                  saving={savingMsg === item.id}
                />
              ))}
            </div>
          )}
        </section>

        {/* ── Sent Section ─────────────────────────────────────────────────── */}
        {sent.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">Sent ({sent.length})</h2>
            </div>
            <div className="space-y-2 opacity-55">
              {sent.map((item) => (
                <QueueCard
                  key={item.id}
                  item={item}
                  onRemove={() => removeFromQueue(item)}
                  onCopy={() => copyMessage(item.message, item.storeName)}
                  removing={removing === item.id}
                  isSent
                />
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
}

// ── Queue Card ────────────────────────────────────────────────────────────────
function QueueCard({
  item,
  onMarkSent,
  onRemove,
  onCopy,
  onSaveMessage,
  markingSent = false,
  removing    = false,
  saving      = false,
  isSent      = false,
}: {
  item: QueueItem;
  onMarkSent?: () => void;
  onRemove: () => void;
  onCopy: () => void;
  onSaveMessage?: (body: string) => void;
  markingSent?: boolean;
  removing?: boolean;
  saving?: boolean;
  isSent?: boolean;
}) {
  const [expanded, setExpanded]   = useState(!isSent);
  const [editing, setEditing]     = useState(false);
  const [draft, setDraft]         = useState(item.message);

  // Keep draft in sync if item.message changes (after save)
  useEffect(() => { setDraft(item.message); }, [item.message]);

  function handleSave() {
    onSaveMessage?.(draft);
    setEditing(false);
  }

  function handleCancel() {
    setDraft(item.message);
    setEditing(false);
  }

  return (
    <div className={cn(
      "bg-slate-900 border rounded-xl overflow-hidden transition-all",
      isSent ? "border-emerald-500/10" : "border-slate-700 hover:border-slate-600"
    )}>
      {/* Card header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0",
          isSent ? "bg-emerald-500/10 text-emerald-400" : "bg-cyan-500/10 text-cyan-400"
        )}>
          {item.storeName[0]?.toUpperCase()}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-white">{item.storeName}</span>
            {isSent ? (
              <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] py-0">Sent ✓</Badge>
            ) : (
              <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px] py-0">Pending</Badge>
            )}
          </div>
          {item.shopifyUrl && (
            <a
              href={item.shopifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-slate-500 hover:text-cyan-400 transition-colors flex items-center gap-1 mt-0.5 w-fit"
            >
              {item.shopifyUrl.replace("https://", "").replace(/\/$/, "")}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 shrink-0">
          {!isSent && !editing && (
            <button
              onClick={() => { setEditing(true); setExpanded(true); }}
              className="p-1.5 text-slate-400 hover:text-violet-400 hover:bg-slate-700 rounded-lg transition-colors"
              title="Edit message"
            >
              <PencilLine className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={onCopy}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
            title="Copy message"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
          </button>
          {item.shopifyUrl && (
            <a href={item.shopifyUrl} target="_blank" rel="noopener noreferrer">
              <button className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors" title="Open store">
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </a>
          )}
          <button
            onClick={onRemove}
            disabled={removing}
            className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-40"
            title="Remove"
          >
            {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          </button>

          {!isSent && onMarkSent && (
            <Button
              size="sm"
              onClick={onMarkSent}
              disabled={markingSent}
              className="h-7 px-3 text-xs bg-emerald-600 hover:bg-emerald-500 text-white ml-1"
            >
              {markingSent ? <Loader2 className="h-3 w-3 animate-spin" /> : <><CheckCircle2 className="h-3 w-3 mr-1" /> Sent</>}
            </Button>
          )}

          <button
            onClick={() => setExpanded((v) => !v)}
            className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-700 rounded-lg transition-colors"
            title={expanded ? "Collapse" : "Expand message"}
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Message body */}
      {expanded && (
        <div className="px-4 pb-4">
          <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-3 space-y-2">
            <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider flex items-center gap-1.5">
              <MessageSquare className="h-3 w-3" />
              WhatsApp Message
              {!isSent && (
                <span className="ml-auto text-[10px] normal-case text-slate-600">
                  {editing ? "editing…" : "click ✏️ to edit"}
                </span>
              )}
            </p>

            {editing ? (
              /* ── Edit mode ── */
              <div className="space-y-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={8}
                  autoFocus
                  className="w-full bg-slate-900 border border-violet-500/40 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-violet-500 resize-none leading-relaxed"
                />
                <p className="text-[11px] text-slate-600 text-right">{draft.length} chars</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleCancel}
                    variant="secondary"
                    className="flex-1 h-7 text-xs"
                  >
                    <X className="h-3 w-3 mr-1" /> Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 h-7 text-xs bg-violet-600 hover:bg-violet-500 text-white"
                  >
                    {saving ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Check className="h-3 w-3 mr-1" />}
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              /* ── Read mode ── */
              <div>
                <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {renderBold(item.message)}
                </p>
                <div className="flex justify-end mt-2">
                  <button
                    onClick={onCopy}
                    className="text-xs text-slate-500 hover:text-cyan-400 flex items-center gap-1 transition-colors"
                  >
                    <ClipboardCopy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, color }: { label: string; value: number; color: "violet" | "amber" | "emerald" }) {
  const colorMap = {
    violet:  "from-violet-600/10 to-indigo-600/10  border-violet-500/20  text-violet-400",
    amber:   "from-amber-600/10  to-orange-600/10  border-amber-500/20   text-amber-400",
    emerald: "from-emerald-600/10 to-teal-600/10   border-emerald-500/20 text-emerald-400",
  };
  return (
    <div className={cn("bg-gradient-to-br border rounded-xl p-4 text-center", colorMap[color])}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function isToday(dateStr?: string | null): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const n = new Date();
  return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
}

function renderBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={i} className="text-white font-semibold">{part.slice(2, -2)}</strong>
      : part
  );
}
