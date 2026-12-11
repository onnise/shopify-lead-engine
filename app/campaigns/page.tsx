"use client";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input, Textarea, Select } from "@/components/ui/input";
import { formatRelativeTime } from "@/lib/utils";
import { NICHES } from "@/lib/categories";
import axios from "axios";
import { toast } from "sonner";
import type { Campaign } from "@/types";
import { Megaphone, Plus, Send, Pause, Trash2, BarChart3 } from "lucide-react";

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    name: "", description: "", subject: "", body: "", targetNiche: "", targetScore: "0",
  });

  useEffect(() => {
    axios.get("/api/campaigns").then((r) => setCampaigns(r.data)).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/campaigns", { ...form, targetScore: parseInt(form.targetScore) });
      setCampaigns((prev) => [res.data, ...prev]);
      toast.success("Campaign created!");
      setModal(false);
    } catch { toast.error("Failed to create campaign"); }
  };

  return (
    <div>
      <TopBar title="Campaigns" subtitle="Email sequence management" />
      <div className="p-6 space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-slate-400">{campaigns.length} campaigns</p>
          <Button onClick={() => setModal(true)}><Plus className="h-4 w-4" /> New Campaign</Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 animate-shimmer rounded-xl" />)}
          </div>
        ) : campaigns.length === 0 ? (
          <Card className="py-16 text-center border-dashed border-slate-700">
            <Megaphone className="h-12 w-12 text-slate-700 mx-auto mb-3" />
            <p className="text-sm text-slate-400">No campaigns yet</p>
            <p className="text-xs text-slate-600 mt-1 mb-4">Create email sequences to reach out to multiple leads</p>
            <Button onClick={() => setModal(true)}><Plus className="h-4 w-4" /> Create Campaign</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {campaigns.map((c) => (
              <Card key={c.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">{c.name}</h3>
                      {c.description && <p className="text-xs text-slate-500 mt-0.5">{c.description}</p>}
                    </div>
                    <Badge variant={c.status === "ACTIVE" ? "success" : c.status === "SENT" ? "info" : "default"}>
                      {c.status}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center mb-4">
                    <div className="bg-slate-800/50 rounded-lg py-2">
                      <p className="text-sm font-bold text-white">{c.sentCount}</p>
                      <p className="text-[10px] text-slate-500">Sent</p>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg py-2">
                      <p className="text-sm font-bold text-white">{c.openCount}</p>
                      <p className="text-[10px] text-slate-500">Opened</p>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg py-2">
                      <p className="text-sm font-bold text-white">{c.replyCount}</p>
                      <p className="text-[10px] text-slate-500">Replied</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">{formatRelativeTime(c.createdAt)}</span>
                    <div className="flex gap-1">
                      {c.targetNiche && <Badge variant="outline" className="text-[10px]">{c.targetNiche}</Badge>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="New Campaign" size="md">
        <form onSubmit={handleCreate} className="p-6 space-y-4">
          <Input label="Campaign Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Q4 Fashion Stores Outreach" required />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief description..." />
          <Input label="Email Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Quick question about {{store_name}}" />
          <Textarea label="Email Template" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Hi {{first_name}}, I noticed..." rows={4} />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Target Niche"
              value={form.targetNiche}
              onChange={(e) => setForm({ ...form, targetNiche: e.target.value })}
              options={[{ value: "", label: "Any niche" }, ...NICHES.map((n) => ({ value: n, label: n }))]}
            />
            <Input label="Min Score" value={form.targetScore} onChange={(e) => setForm({ ...form, targetScore: e.target.value })} type="number" min="0" max="100" />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" type="button" onClick={() => setModal(false)}>Cancel</Button>
            <Button className="flex-1" type="submit">Create Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
