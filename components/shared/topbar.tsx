"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Bell, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function TopBar({ title, subtitle }: { title: string; subtitle?: string }) {
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) router.push(`/leads?search=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <header className="h-14 md:h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-40 flex items-center px-4 md:px-6 gap-3">
      <div className="flex-1 min-w-0">
        <h1 className="text-base md:text-lg font-bold text-white leading-none truncate">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5 hidden sm:block">{subtitle}</p>}
      </div>

      <form onSubmit={handleSearch} className="relative hidden sm:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search leads..."
          className={cn(
            "w-40 md:w-56 bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-300",
            "placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-violet-500/50 focus:border-violet-500",
            "transition-all duration-150 focus:w-52 md:focus:w-72"
          )}
        />
      </form>

      <button className="relative p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
        <Bell className="h-4 w-4" />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-violet-500 rounded-full" />
      </button>

      <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold cursor-pointer shadow-lg shadow-violet-500/30 shrink-0">
        A
      </div>
    </header>
  );
}
