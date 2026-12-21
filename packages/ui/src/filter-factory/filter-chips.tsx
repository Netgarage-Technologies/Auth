"use client";

import React from "react";
import { X, RotateCcw } from "lucide-react";
import { FilterDefinition, FilterValues, FilterValue } from "./types";
import { Badge } from "../badge";
import { Button } from "../button";

export interface FilterChipsProps {
  filters: FilterDefinition[];
  values: FilterValues;
  onRemove: (filterId: string) => void;
  onClearAll: () => void;
  className?: string;
}

export function FilterChips({
  filters,
  values,
  onRemove,
  onClearAll,
  className = "",
}: FilterChipsProps) {
  // Find active filters
  const activeEntries = Object.entries(values).filter(([_, val]) => {
    if (val === undefined || val === null || val === "" || val === "all") return false;
    if (Array.isArray(val) && val.length === 0) return false;
    if (typeof val === "object") {
      const obj = val as Record<string, any>;
      return Object.values(obj).some((v) => v !== undefined && v !== null && v !== "");
    }
    return true;
  });

  if (activeEntries.length === 0) return null;

  const formatValueLabel = (def: FilterDefinition, val: FilterValue): string => {
    if (def.type === "multi-select" || def.type === "pill-group") {
      const arr = Array.isArray(val) ? val : [val];
      const labels = arr.map((item) => {
        const opt = def.options?.find((o) => o.value === item);
        return opt ? opt.label : String(item);
      });
      return labels.join(", ");
    }

    if (def.type === "select") {
      const opt = def.options?.find((o) => o.value === val);
      return opt ? opt.label : String(val);
    }

    if (def.type === "boolean") {
      return val ? "Yes" : "No";
    }

    if (def.type === "number-range") {
      const range = val as { min?: number; max?: number };
      const unit = def.unit || "";
      if (range.min !== undefined && range.max !== undefined) {
        return `${unit}${range.min} - ${unit}${range.max}`;
      }
      if (range.min !== undefined) return `≥ ${unit}${range.min}`;
      if (range.max !== undefined) return `≤ ${unit}${range.max}`;
    }

    if (def.type === "date-range" || def.type === "date-preset") {
      const range = val as { from?: string; to?: string; preset?: string };
      if (range.preset) {
        const presets: Record<string, string> = {
          today: "Today",
          yesterday: "Yesterday",
          this_week: "This Week",
          this_month: "This Month",
          last_30_days: "Last 30 Days",
        };
        return presets[range.preset] || range.preset;
      }
      if (range.from && range.to) return `${range.from} to ${range.to}`;
      if (range.from) return `From ${range.from}`;
      if (range.to) return `Until ${range.to}`;
    }

    return String(val);
  };

  return (
    <div className={`flex flex-wrap items-center gap-1.5 py-1 ${className}`}>
      <span className="text-[11px] text-[var(--ink-tertiary)] font-medium">Applied:</span>

      {activeEntries.map(([key, val]) => {
        const def = filters.find((f) => f.id === key) || {
          id: key,
          label: key.replace(/_/g, " "),
          type: "text" as const,
        };
        const displayVal = formatValueLabel(def, val);

        return (
          <div
            key={key}
            className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-0.5 rounded-full bg-[var(--canvas-inset)] text-[11px] text-[var(--ink-primary)] group"
          >
            <span className="font-semibold text-[var(--ink-tertiary)]">{def.label}:</span>
            <span className="truncate max-w-[140px] text-[var(--brand-primary)] font-semibold">{displayVal}</span>
            <button
              type="button"
              onClick={() => onRemove(key)}
              className="w-4 h-4 rounded-full flex items-center justify-center text-[var(--ink-tertiary)] hover:text-white hover:bg-red-500 transition-colors cursor-pointer"
              title={`Remove ${def.label} filter`}
            >
              <X size={10} />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onClearAll}
        className="text-[11px] text-[var(--ink-tertiary)] hover:text-red-500 font-medium px-2 py-0.5 rounded-full hover:bg-red-500/10 transition-colors flex items-center gap-1 ml-0.5"
      >
        <RotateCcw size={10} />
        <span>Clear all</span>
      </button>
    </div>
  );
}
