"use client";
import { useState, useRef, useEffect } from "react";
import { TopBar } from "@/components/shared/topbar";
import { Button } from "@/components/ui/button";
import { cn, formatRelativeTime } from "@/lib/utils";
import axios from "axios";
import { toast } from "sonner";
import type { AIMessage } from "@/types";
import { Bot, Send, User, Zap, Sparkles, RotateCcw } from "lucide-react";

const QUICK_ACTIONS = [
  "Which leads should I prioritize this week?",
  "What's my current pipeline value?",
  "How many leads need a follow-up email?",
  "What are the most common issues in analyzed stores?",
  "Give me tips to improve my outreach response rate",
  "Summarize my agency performance",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hi! I'm your Agency OS AI assistant. I have full visibility into your leads, pipeline, and analysis data. Ask me anything — from which leads to prioritize, to advice on your outreach strategy, to insights about your pipeline. How can I help?",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const content = (text || input).trim();
    if (!content) return;

    setInput("");
    const userMsg: AIMessage = { id: Date.now().toString(), role: "user", content, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await axios.post("/api/ai", { message: content });
      const aiMsg: AIMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: res.data.response,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      toast.error("AI request failed");
      const errMsg: AIMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "I'm having trouble connecting right now. Please check your OpenAI API key in Settings.",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-0px)]">
      <TopBar title="AI Assistant" subtitle="Your intelligent agency co-pilot" />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex items-start gap-3", msg.role === "user" && "flex-row-reverse")}>
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                  msg.role === "assistant"
                    ? "bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg shadow-violet-500/30"
                    : "bg-slate-700"
                )}>
                  {msg.role === "assistant" ? (
                    <Bot className="h-4 w-4 text-white" />
                  ) : (
                    <User className="h-4 w-4 text-slate-300" />
                  )}
                </div>
                <div className={cn(
                  "max-w-[75%] rounded-2xl px-4 py-3",
                  msg.role === "assistant"
                    ? "bg-slate-800 border border-slate-700 rounded-tl-sm"
                    : "bg-violet-600 text-white rounded-tr-sm"
                )}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  <p className="text-[10px] mt-1.5 opacity-50">{formatRelativeTime(msg.timestamp)}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shrink-0 shadow-lg shadow-violet-500/30">
                  <Bot className="h-4 w-4 text-white" />
                </div>
                <div className="bg-slate-800 border border-slate-700 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-800 p-4 space-y-3">
            {messages.length <= 1 && (
              <div className="flex flex-wrap gap-2">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action}
                    onClick={() => sendMessage(action)}
                    className="text-xs text-slate-400 hover:text-violet-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-violet-500/30 rounded-lg px-3 py-1.5 transition-all"
                  >
                    {action}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-end gap-3">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything about your leads, pipeline, or strategy..."
                  rows={1}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 resize-none transition-colors"
                  style={{ minHeight: "44px", maxHeight: "120px" }}
                  onInput={(e) => {
                    const t = e.target as HTMLTextAreaElement;
                    t.style.height = "auto";
                    t.style.height = Math.min(t.scrollHeight, 120) + "px";
                  }}
                />
              </div>
              <Button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                loading={loading}
                className="shrink-0 h-11 w-11 p-0"
              >
                <Send className="h-4 w-4" />
              </Button>
              <button
                onClick={() => setMessages([messages[0]])}
                className="shrink-0 h-11 w-11 flex items-center justify-center text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-xl transition-colors border border-transparent hover:border-slate-700"
                title="Clear conversation"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-600 text-center">
              Press Enter to send · Shift+Enter for new line · Powered by Llama 3.1 via Groq (free)
            </p>
          </div>
        </div>

        <div className="w-72 shrink-0 border-l border-slate-800 p-4 space-y-4 hidden xl:block">
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Capabilities
            </h3>
            <div className="space-y-2">
              {[
                "Analyze your lead pipeline",
                "Prioritize follow-ups",
                "Outreach strategy advice",
                "CRO insights & tips",
                "Sales forecasting",
                "Niche research",
              ].map((cap) => (
                <div key={cap} className="flex items-center gap-2 text-xs text-slate-400">
                  <div className="w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />
                  {cap}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Quick Actions</h3>
            <div className="space-y-1.5">
              {QUICK_ACTIONS.slice(0, 4).map((action) => (
                <button
                  key={action}
                  onClick={() => sendMessage(action)}
                  className="w-full text-left text-xs text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg px-3 py-2 transition-all"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
