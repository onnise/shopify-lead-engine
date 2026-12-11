import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/shared/sidebar";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Agency OS — Shopify Growth Platform",
  description: "AI-powered lead discovery, store analysis, and CRO audits for Shopify agencies",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
        <body className="bg-[#020817] text-slate-100 antialiased" suppressHydrationWarning>
        <Providers>
          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <main className="flex-1 overflow-y-auto pb-20 md:pb-0">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
