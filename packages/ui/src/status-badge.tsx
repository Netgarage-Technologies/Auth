"use client";

import * as React from "react";
import { cn } from "./utils";

export type StatusCategory =
  | "lead_status"
  | "opportunity_stage"
  | "quote_status"
  | "task_status"
  | "activity_type"
  | "generic";

export type PriorityLevel = "urgent" | "high" | "medium" | "low" | string;

const STATUS_STYLE_MAP: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  // Leads
  new: { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500/20", dot: "bg-blue-500" },
  contacted: { bg: "bg-purple-500/10", text: "text-purple-600", border: "border-purple-500/20", dot: "bg-purple-500" },
  qualified: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/20", dot: "bg-emerald-500" },
  unqualified: { bg: "bg-slate-500/10", text: "text-slate-600", border: "border-slate-500/20", dot: "bg-slate-400" },
  converted: { bg: "bg-indigo-500/10", text: "text-indigo-600", border: "border-indigo-500/20", dot: "bg-indigo-500" },

  // Deals / Opportunities
  prospecting: { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500/20", dot: "bg-blue-500" },
  qualification: { bg: "bg-indigo-500/10", text: "text-indigo-600", border: "border-indigo-500/20", dot: "bg-indigo-500" },
  proposal: { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500/20", dot: "bg-amber-500" },
  negotiation: { bg: "bg-orange-500/10", text: "text-orange-600", border: "border-orange-500/20", dot: "bg-orange-500" },
  won: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/20", dot: "bg-emerald-500" },
  lost: { bg: "bg-rose-500/10", text: "text-rose-600", border: "border-rose-500/20", dot: "bg-rose-500" },

  // Quotes
  draft: { bg: "bg-slate-500/10", text: "text-slate-600", border: "border-slate-500/20", dot: "bg-slate-400" },
  in_review: { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500/20", dot: "bg-amber-500" },
  approved: { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500/20", dot: "bg-blue-500" },
  sent: { bg: "bg-indigo-500/10", text: "text-indigo-600", border: "border-indigo-500/20", dot: "bg-indigo-500" },
  accepted: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/20", dot: "bg-emerald-500" },
  rejected: { bg: "bg-rose-500/10", text: "text-rose-600", border: "border-rose-500/20", dot: "bg-rose-500" },

  // Tasks
  pending: { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500/20", dot: "bg-amber-500" },
  in_progress: { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500/20", dot: "bg-blue-500" },
  completed: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/20", dot: "bg-emerald-500" },
  cancelled: { bg: "bg-slate-500/10", text: "text-slate-500", border: "border-slate-500/20", dot: "bg-slate-400" },

  // Generic
  active: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/20", dot: "bg-emerald-500" },
  inactive: { bg: "bg-slate-500/10", text: "text-slate-500", border: "border-slate-500/20", dot: "bg-slate-400" },
  published: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/20", dot: "bg-emerald-500" },
  archived: { bg: "bg-slate-500/10", text: "text-slate-500", border: "border-slate-500/20", dot: "bg-slate-400" },
};

const PRIORITY_STYLE_MAP: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  urgent: { bg: "bg-red-500/10", text: "text-red-600", border: "border-red-500/20", dot: "bg-red-500" },
  high: { bg: "bg-orange-500/10", text: "text-orange-600", border: "border-orange-500/20", dot: "bg-orange-500" },
  medium: { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500/20", dot: "bg-amber-500" },
  low: { bg: "bg-slate-500/10", text: "text-slate-600", border: "border-slate-500/20", dot: "bg-slate-400" },
};

function formatLabel(str: string): string {
  if (!str) return "";
  return str
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: string;
  label?: string;
  showDot?: boolean;
  size?: "sm" | "md";
}

export function StatusBadge({
  status,
  label,
  showDot = true,
  size = "sm",
  className,
  ...props
}: StatusBadgeProps) {
  const normalized = (status || "").toLowerCase().replace(/[\s-]/g, "_");
  const style = STATUS_STYLE_MAP[normalized] || {
    bg: "bg-slate-500/10",
    text: "text-slate-600",
    border: "border-slate-500/20",
    dot: "bg-slate-400",
  };

  const displayText = label || formatLabel(status);

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border transition-colors",
        size === "sm" ? "px-2 py-0.5 text-[11px] gap-1.5" : "px-2.5 py-1 text-xs gap-2",
        style.bg,
        style.text,
        style.border,
        className
      )}
      {...props}
    >
      {showDot && (
        <span
          className={cn(
            "rounded-full shrink-0",
            size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2",
            style.dot
          )}
        />
      )}
      <span className="truncate">{displayText}</span>
    </span>
  );
}

export interface PriorityBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  priority: PriorityLevel;
  label?: string;
  showDot?: boolean;
  size?: "sm" | "md";
}

export function PriorityBadge({
  priority,
  label,
  showDot = true,
  size = "sm",
  className,
  ...props
}: PriorityBadgeProps) {
  const normalized = (priority || "low").toLowerCase().replace(/[\s-]/g, "_");
  const style = PRIORITY_STYLE_MAP[normalized] || PRIORITY_STYLE_MAP.low;
  const displayText = label || formatLabel(priority);

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border transition-colors",
        size === "sm" ? "px-2 py-0.5 text-[11px] gap-1.5" : "px-2.5 py-1 text-xs gap-2",
        style.bg,
        style.text,
        style.border,
        className
      )}
      {...props}
    >
      {showDot && (
        <span
          className={cn(
            "rounded-full shrink-0",
            size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2",
            style.dot
          )}
        />
      )}
      <span className="truncate">{displayText}</span>
    </span>
  );
}
