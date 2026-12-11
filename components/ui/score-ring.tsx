"use client";
import { cn } from "@/lib/utils";

interface ScoreRingProps {
  score: number;
  size?: "sm" | "md" | "lg" | "xl";
  label?: string;
  className?: string;
}

export function ScoreRing({ score, size = "md", label, className }: ScoreRingProps) {
  const sizes = {
    sm: { dim: 56, stroke: 5, fontSize: "text-sm", labelSize: "text-[9px]" },
    md: { dim: 80, stroke: 6, fontSize: "text-lg", labelSize: "text-[10px]" },
    lg: { dim: 110, stroke: 8, fontSize: "text-2xl", labelSize: "text-xs" },
    xl: { dim: 140, stroke: 10, fontSize: "text-3xl", labelSize: "text-sm" },
  };

  const { dim, stroke, fontSize, labelSize } = sizes[size];
  const radius = (dim - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const getColor = () => {
    if (score >= 80) return "#34d399";
    if (score >= 60) return "#fbbf24";
    if (score >= 40) return "#f97316";
    return "#f87171";
  };

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg width={dim} height={dim} className="-rotate-90">
        <circle
          cx={dim / 2}
          cy={dim / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={stroke}
        />
        <circle
          cx={dim / 2}
          cy={dim / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("font-bold text-white leading-none", fontSize)}>{score}</span>
        {label && <span className={cn("text-slate-400 mt-0.5 leading-none", labelSize)}>{label}</span>}
      </div>
    </div>
  );
}
