"use client";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { formatRelativeTime } from "@/lib/utils";
import axios from "axios";
import { toast } from "sonner";
import type { OutreachEmail } from "@/types";
import { Send, Copy, Trash2, CheckCircle, MessageSquare, Phone } from "lucide-react";

export default function OutreachPage() {
  const [emails, setEmails] = useState<(OutreachEmail & { lead: { storeName: string; shopifyUrl: string } })[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewEmail, setViewEmail] = useState<(OutreachEmail & { lead: { storeName: string } }) | null>(null);

  useEffect(() => {
    axios.get("/api/outreach")
      .then((r) => setEmails(r.data))
      .finally(() => setLoading(false));
  }, []);

  const markSent = async (id: string) => {
    try {
      await axios.patch(`/api/outreach/${id}`, { status: "SENT", sentAt: new Date() });
      toast.success("Marked as sent!");
      const res = await axios.get("/api/outreach");
      setEmails(res.data);
    } catch { toast.error("Failed to update"); }
  };

  const deleteEmail = async (id: string) => {
    try {
      await axios.delete(`/api/outreach/${id}`);
      setEmails((prev) => prev.filter((e) => e.id !== id));
      toast.success("Deleted");
    } catch { toast.error("Failed to delete"); }
  };

  const stats = {
    total: emails.length,
    sent: emails.filter((e) => e.status === "SENT").length,
    opened: emails.filter((e) => e.openedAt).length,
    replied: emails.filter((e) => e.repliedAt).length,
  };

  return (
    <div>
      <TopBar title="Outreach" subtitle="WhatsApp message management" />
      <div className="p-4 md:p-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Total Messages", value: stats.total, icon: MessageSquare, color: "text-violet-400" },
            { label: "Sent", value: stats.sent, icon: Send, color: "text-emerald-400" },
            { label: "Opened", value: stats.opened, icon: CheckCircle, color: "text-blue-400" },
            { label: "Replied", value: stats.replied, icon: Phone, color: "text-amber-400" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.label}>
                <CardContent className="p-4 flex items-center gap-3">
                  <Icon className={`h-5 w-5 ${s.color}`} />
                  <div>
                    <p className="text-xl font-bold text-white">{s.value}</p>
                    <p className="text-xs text-slate-500">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          {loading ? (
            <div className="divide-y divide-slate-800">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="px-6 py-4 flex gap-4 items-center">
                  <div className="h-3 w-48 animate-shimmer rounded" />
                  <div className="h-3 w-32 animate-shimmer rounded" />
                </div>
              ))}
            </div>
          ) : emails.length === 0 ? (
            <div className="py-16 text-center">
              <MessageSquare className="h-12 w-12 text-slate-700 mx-auto mb-3" />
              <p className="text-sm text-slate-400">No messages yet</p>
              <p className="text-xs text-slate-600 mt-1">Generate WhatsApp messages from a lead's detail page</p>
            </div>
          ) : (
            <div>
              <div className="hidden md:grid px-6 py-3 border-b border-slate-800 grid-cols-12 gap-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                <div className="col-span-3">Store</div>
                <div className="col-span-4">Label</div>
                <div className="col-span-2">Type</div>
                <div className="col-span-1">Status</div>
                <div className="col-span-2 text-right">Actions</div>
              </div>
              <div className="divide-y divide-slate-800/50">
                {emails.map((email) => (
                  <div key={email.id} className="px-4 md:px-6 py-3.5 flex md:grid md:grid-cols-12 gap-3 md:gap-4 items-center hover:bg-slate-800/20 transition-colors group">
                    <div className="flex-1 md:col-span-3 min-w-0">
                      <p className="text-xs font-medium text-white truncate">{email.lead?.storeName}</p>
                      <p className="text-[10px] text-slate-500">{formatRelativeTime(email.createdAt)}</p>
                    </div>
                    <div className="hidden md:block md:col-span-4">
                      <p className="text-xs text-slate-300 truncate">{email.subject}</p>
                    </div>
                    <div className="hidden md:block md:col-span-2">
                      <Badge variant="outline" className="text-[10px]">{email.type.replace(/_/g, " ")}</Badge>
                    </div>
                    <div className="md:col-span-1">
                      <Badge variant={email.status === "SENT" ? "success" : email.status === "REPLIED" ? "info" : "default"}>
                        {email.status}
                      </Badge>
                    </div>
                    <div className="md:col-span-2 flex items-center justify-end gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => setViewEmail(email as any)}
                        className="p-1.5 text-slate-500 hover:text-violet-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="View"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => { navigator.clipboard.writeText(email.body); toast.success("Copied! Paste into WhatsApp 📱"); }}
                        className="p-1.5 text-slate-500 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Copy for WhatsApp"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {email.status === "DRAFT" && (
                        <button
                          onClick={() => markSent(email.id)}
                          className="p-1.5 text-slate-500 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors"
                          title="Mark as sent"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => deleteEmail(email.id)}
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal open={!!viewEmail} onClose={() => setViewEmail(null)} title="WhatsApp Message" size="md">
        {viewEmail && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">For</p>
                <p className="text-sm text-white font-medium">{viewEmail.lead?.storeName}</p>
              </div>
              <Badge variant="outline" className="text-[10px]">{viewEmail.type.replace(/_/g, " ")}</Badge>
            </div>

            {/* WhatsApp-style bubble */}
            <div className="bg-[#1a2f1a] rounded-2xl rounded-tl-sm p-4 border border-[#2a5a2a]">
              <pre className="text-sm text-[#d1f7c4] whitespace-pre-wrap font-sans leading-relaxed">
                {viewEmail.body}
              </pre>
              <p className="text-[10px] text-[#6a9a6a] text-right mt-2">{formatRelativeTime(viewEmail.createdAt)}</p>
            </div>

            <div className="flex gap-2">
              <Button
                className="flex-1 bg-[#25D366] hover:bg-[#1da851] text-white border-0"
                onClick={() => { navigator.clipboard.writeText(viewEmail.body); toast.success("Copied! Paste into WhatsApp 📱"); }}
              >
                <Copy className="h-4 w-4" /> Copy for WhatsApp
              </Button>
              {viewEmail.status === "DRAFT" && (
                <Button
                  variant="outline"
                  onClick={() => { markSent(viewEmail.id); setViewEmail(null); }}
                >
                  <Send className="h-4 w-4" /> Mark Sent
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
