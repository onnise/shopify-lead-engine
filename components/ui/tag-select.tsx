"use client";
import { useState, useRef, useEffect } from "react";
import { X, ChevronDown, Search, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import { TAG_GROUPS, PREDEFINED_TAGS } from "@/lib/categories";

interface TagSelectProps {
  label?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  className?: string;
}

export function TagSelect({ label, value, onChange, className }: TagSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [customInput, setCustomInput] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 10);
  }, [open]);

  const toggle = (tag: string) => {
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  };

  const remove = (tag: string) => onChange(value.filter((t) => t !== tag));

  const addCustom = () => {
    const t = customInput.trim();
    if (t && !value.includes(t)) {
      onChange([...value, t]);
    }
    setCustomInput("");
  };

  const filteredGroups: Record<string, string[]> = {};
  for (const [group, tags] of Object.entries(TAG_GROUPS)) {
    const filtered = query ? tags.filter((t) => t.toLowerCase().includes(query.toLowerCase())) : tags;
    if (filtered.length > 0) filteredGroups[group] = filtered;
  }
  const allFiltered = query
    ? PREDEFINED_TAGS.filter((t) => t.toLowerCase().includes(query.toLowerCase()))
    : null;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && <label className="text-sm font-medium text-slate-300">{label}</label>}
      <div ref={ref} className="relative">
        {/* Trigger / selected tags display */}
        <div
          onClick={() => setOpen(!open)}
          className={cn(
            "min-h-[38px] w-full flex flex-wrap items-center gap-1.5 bg-slate-900 border rounded-lg px-2.5 py-1.5 cursor-pointer transition-colors",
            open ? "border-violet-500 ring-1 ring-violet-500" : "border-slate-700 hover:border-slate-600"
          )}
        >
          {value.length === 0 && (
            <span className="text-sm text-slate-500 flex items-center gap-1.5 py-0.5">
              <Tag className="h-3.5 w-3.5" /> Add tags...
            </span>
          )}
          {value.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-violet-600/20 text-violet-300 border border-violet-500/30 rounded-md text-xs font-medium"
            >
              {tag}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); remove(tag); }}
                className="hover:text-white transition-colors"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
          <ChevronDown className={cn("h-3.5 w-3.5 text-slate-500 ml-auto shrink-0 transition-transform", open && "rotate-180")} />
        </div>

        {/* Dropdown */}
        {open && (
          <div className="absolute z-50 mt-1 w-full bg-slate-900 border border-slate-700 rounded-xl shadow-xl overflow-hidden">
            {/* Search */}
            <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-800">
              <Search className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tags..."
                className="flex-1 bg-transparent text-sm text-slate-200 placeholder:text-slate-500 outline-none"
              />
            </div>

            <div className="max-h-64 overflow-y-auto p-2 space-y-3">
              {/* Grouped tags */}
              {Object.entries(query ? {} : TAG_GROUPS).map(([group, tags]) => (
                <div key={group}>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-1 mb-1">{group}</p>
                  <div className="flex flex-wrap gap-1">
                    {tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggle(tag)}
                        className={cn(
                          "px-2 py-0.5 rounded-md text-xs font-medium border transition-all",
                          value.includes(tag)
                            ? "bg-violet-600/20 text-violet-300 border-violet-500/40"
                            : "bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-500 hover:text-slate-200"
                        )}
                      >
                        {value.includes(tag) && "✓ "}{tag}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Search results (flat) */}
              {query && (
                <div className="flex flex-wrap gap-1">
                  {PREDEFINED_TAGS.filter((t) => t.toLowerCase().includes(query.toLowerCase())).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggle(tag)}
                      className={cn(
                        "px-2 py-0.5 rounded-md text-xs font-medium border transition-all",
                        value.includes(tag)
                          ? "bg-violet-600/20 text-violet-300 border-violet-500/40"
                          : "bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-500 hover:text-slate-200"
                      )}
                    >
                      {value.includes(tag) && "✓ "}{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Custom tag input */}
            <div className="border-t border-slate-800 px-3 py-2 flex items-center gap-2">
              <input
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustom())}
                placeholder="Add custom tag..."
                className="flex-1 bg-transparent text-xs text-slate-300 placeholder:text-slate-600 outline-none"
              />
              <button
                type="button"
                onClick={addCustom}
                disabled={!customInput.trim()}
                className="text-xs text-violet-400 hover:text-violet-300 disabled:opacity-40 transition-colors font-medium"
              >
                Add
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
