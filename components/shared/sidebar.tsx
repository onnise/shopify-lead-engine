"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { APP_VERSION } from "@/lib/version";
import {
  LayoutDashboard,
  Search,
  Users,
  BarChart3,
  Mail,
  Kanban,
  Megaphone,
  Bot,
  Settings,
  Zap,
  ChevronRight,
  Target,
  Rocket,
  Send,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/discovery", label: "Discovery", icon: Search },
  { href: "/niche-hunter", label: "Niche Hunter", icon: Target },
  { href: "/auto-hunt", label: "Auto Hunt", icon: Rocket },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/queue", label: "Outreach Queue", icon: Send },
  { href: "/audits", label: "CRO Audits", icon: BarChart3 },
  { href: "/outreach", label: "Outreach", icon: Mail },
  { href: "/pipeline", label: "Pipeline", icon: Kanban },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/assistant", label: "AI Assistant", icon: Bot },
];

// Bottom nav shows only the most-used 5 items on mobile
const BOTTOM_NAV = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/discovery", label: "Discover", icon: Search },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/queue", label: "Queue", icon: Send },
  { href: "/niche-hunter", label: "Hunter", icon: Target },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* ── Desktop sidebar (hidden on mobile) ────────────── */}
      <aside className="hidden md:flex w-64 shrink-0 bg-slate-950 border-r border-slate-800 flex-col h-screen sticky top-0">
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="font-bold text-white text-sm leading-none">Agency OS</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Shopify Growth Platform</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 group",
                  active
                    ? "bg-violet-600/20 text-violet-300 border border-violet-500/20"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active ? "text-violet-400" : "text-slate-500 group-hover:text-slate-300")} />
                <span className="font-medium">{label}</span>
                {active && <ChevronRight className="h-3 w-3 ml-auto text-violet-400" />}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-slate-800">
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 group",
              pathname === "/settings"
                ? "bg-violet-600/20 text-violet-300 border border-violet-500/20"
                : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
            )}
          >
            <Settings className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-300" />
            <span className="font-medium">Settings</span>
          </Link>

          <div className="mt-3 px-3 py-3 bg-gradient-to-br from-violet-600/10 to-indigo-600/10 border border-violet-500/20 rounded-xl">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-medium text-slate-300">System Active</span>
              </div>
              <span className="text-[10px] text-slate-600 font-mono">v{APP_VERSION}</span>
            </div>
            <p className="text-[11px] text-slate-500">AI analysis engine running</p>
          </div>
        </div>
      </aside>

      {/* ── Mobile bottom navigation bar ──────────────────── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 flex items-center justify-around px-2 py-2 safe-area-pb">
        {BOTTOM_NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all min-w-[56px]",
                active ? "text-violet-400" : "text-slate-500"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "drop-shadow-[0_0_6px_rgba(139,92,246,0.6)]")} />
              <span className={cn("text-[10px] font-medium", active ? "text-violet-400" : "text-slate-600")}>
                {label}
              </span>
            </Link>
          );
        })}
        <Link
          href="/settings"
          className={cn(
            "flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all min-w-[56px]",
            pathname === "/settings" ? "text-violet-400" : "text-slate-500"
          )}
        >
          <Settings className={cn("h-5 w-5", pathname === "/settings" && "drop-shadow-[0_0_6px_rgba(139,92,246,0.6)]")} />
          <span className={cn("text-[10px] font-medium", pathname === "/settings" ? "text-violet-400" : "text-slate-600")}>
            More
          </span>
        </Link>
      </nav>
    </>
  );
}
