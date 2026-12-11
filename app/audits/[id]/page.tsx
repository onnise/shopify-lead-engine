"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { TopBar } from "@/components/shared/topbar";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function AuditDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  useEffect(() => {
    router.replace(`/leads/${id}`);
  }, [id, router]);

  return (
    <div>
      <TopBar title="Redirecting..." />
      <div className="p-6">
        <p className="text-slate-400 text-sm">Redirecting to lead detail page...</p>
      </div>
    </div>
  );
}
