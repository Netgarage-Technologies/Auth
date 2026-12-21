"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Hash,
  DollarSign,
  Activity,
  Layers,
} from "lucide-react";
import { DataTableColumn, DataViewConfig } from "../types";

export interface ChartViewProps<T extends Record<string, any>> {
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  config: DataViewConfig;
  onConfigChange?: (newConfig: Partial<DataViewConfig>) => void;
  groupByOptions?: { label: string; field: string }[];
  numericFieldOptions?: { label: string; field: string }[];
  emptyState?: React.ReactNode;
}

const PALETTE = [
  "#6366f1", // Indigo
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#ec4899", // Pink
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
  "#f97316", // Orange
  "#14b8a6", // Teal
  "#ef4444", // Red
];

export function ChartView<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  config,
  onConfigChange,
  groupByOptions,
  numericFieldOptions,
  emptyState,
}: ChartViewProps<T>) {
  const [chartType, setChartType] = useState<"bar" | "donut">("bar");

  // Determine active category and metric fields
  const categoryField =
    config.chartConfig?.xAxisField ||
    config.groupByField ||
    (groupByOptions && groupByOptions.length > 0
      ? groupByOptions[0].field
      : columns.find((c) => c.isCategory || c.id === "status" || c.id === "type" || c.id === "priority")
          ?.id || "status");

  const metricField =
    config.chartConfig?.metricField ||
    (numericFieldOptions && numericFieldOptions.length > 0 ? numericFieldOptions[0].field : undefined);

  const aggregation = config.chartConfig?.aggregationType || "count";

  // Compute breakdown aggregations
  const stats = useMemo(() => {
    const map: Record<string, { key: string; label: string; count: number; sum: number }> = {};

    let totalSum = 0;
    let totalCount = 0;

    data.forEach((item) => {
      let rawCat = item[categoryField];
      if (rawCat === null || rawCat === undefined || rawCat === "") rawCat = "Unassigned";
      const key = String(rawCat);

      if (!map[key]) {
        let label = key;
        if (typeof rawCat === "string") {
          label = rawCat.charAt(0).toUpperCase() + rawCat.slice(1).replace(/_/g, " ");
        }
        map[key] = { key, label, count: 0, sum: 0 };
      }

      map[key].count += 1;
      totalCount += 1;

      if (metricField) {
        const val = item[metricField];
        if (typeof val === "number") {
          map[key].sum += val;
          totalSum += val;
        }
      }
    });

    const items = Object.values(map).map((entry, idx) => {
      const value = aggregation === "sum" ? entry.sum : aggregation === "avg" ? (entry.count > 0 ? entry.sum / entry.count : 0) : entry.count;
      const totalBase = aggregation === "count" ? totalCount : totalSum || 1;
      const percentage = totalBase > 0 ? Math.round((value / totalBase) * 100) : 0;
      return {
        ...entry,
        value,
        percentage,
        color: PALETTE[idx % PALETTE.length],
      };
    });

    // Sort descending by value
    items.sort((a, b) => b.value - a.value);

    return {
      items,
      totalCount,
      totalSum,
      avg: totalCount > 0 ? totalSum / totalCount : 0,
      topCategory: items[0]?.label || "N/A",
    };
  }, [data, categoryField, metricField, aggregation]);

  if (data.length === 0 && !loading) {
    return (
      <div className="p-12">
        {emptyState || (
          <div className="text-center py-12 text-[var(--ink-tertiary)] text-xs">
            No data available for chart analytics.
          </div>
        )}
      </div>
    );
  }

  const maxValue = Math.max(...stats.items.map((i) => i.value), 1);

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-default)] shadow-2xs">
          <div className="flex items-center justify-between text-[var(--ink-tertiary)]">
            <span className="text-xs font-medium">Total Records</span>
            <Hash size={16} />
          </div>
          <p className="text-2xl font-bold text-[var(--ink-primary)] mt-1.5">{stats.totalCount}</p>
          <span className="text-[11px] text-[var(--ink-secondary)]">Total volume in view</span>
        </div>

        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-default)] shadow-2xs">
          <div className="flex items-center justify-between text-[var(--ink-tertiary)]">
            <span className="text-xs font-medium">Top Category</span>
            <Activity size={16} />
          </div>
          <p className="text-xl font-bold text-[var(--brand-primary)] mt-1.5 truncate">
            {stats.topCategory}
          </p>
          <span className="text-[11px] text-[var(--ink-secondary)]">Highest frequency category</span>
        </div>

        {metricField && (
          <>
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-default)] shadow-2xs">
              <div className="flex items-center justify-between text-[var(--ink-tertiary)]">
                <span className="text-xs font-medium">Aggregate Sum</span>
                <DollarSign size={16} />
              </div>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1.5">
                ${stats.totalSum.toLocaleString()}
              </p>
              <span className="text-[11px] text-[var(--ink-secondary)]">Total value across records</span>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-default)] shadow-2xs">
              <div className="flex items-center justify-between text-[var(--ink-tertiary)]">
                <span className="text-xs font-medium">Average Metric</span>
                <TrendingUp size={16} />
              </div>
              <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1.5">
                ${Math.round(stats.avg).toLocaleString()}
              </p>
              <span className="text-[11px] text-[var(--ink-secondary)]">Mean value per record</span>
            </div>
          </>
        )}
      </div>

      {/* Chart Canvas & Controls */}
      <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--canvas-default)] shadow-2xs space-y-5">
        {/* Controls header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--ink-primary)]">Distribution By:</span>
            <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--surface-overlay)] text-[var(--ink-primary)] capitalize">
              {categoryField.replace(/_/g, " ")}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors ${
                chartType === "bar"
                  ? "bg-[var(--brand-primary)] text-white shadow-2xs"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              <BarChart3 size={14} />
              <span>Bar</span>
            </button>
            <button
              type="button"
              onClick={() => setChartType("donut")}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors ${
                chartType === "donut"
                  ? "bg-[var(--brand-primary)] text-white shadow-2xs"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              <PieChartIcon size={14} />
              <span>Donut</span>
            </button>
          </div>
        </div>

        {/* Visual Charts */}
        {chartType === "bar" ? (
          <div className="space-y-3.5 pt-2">
            {stats.items.map((item) => (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="font-semibold text-[var(--ink-primary)]">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
                    <span className="font-medium text-[var(--ink-primary)]">
                      {aggregation === "sum" || aggregation === "avg"
                        ? `$${item.value.toLocaleString()}`
                        : item.value}
                    </span>
                    <span className="text-[11px] text-[var(--ink-tertiary)]">({item.percentage}%)</span>
                  </div>
                </div>

                {/* Bar line */}
                <div className="h-3 w-full rounded-full bg-[var(--surface-overlay)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.max(item.percentage, 2)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-4">
            {/* SVG Donut */}
            <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 transform">
                {(() => {
                  let accumulatedPercent = 0;
                  return stats.items.map((item) => {
                    const strokeDasharray = `${item.percentage} ${100 - item.percentage}`;
                    const strokeDashoffset = -accumulatedPercent;
                    accumulatedPercent += item.percentage;

                    return (
                      <circle
                        key={item.key}
                        cx="50"
                        cy="50"
                        r="38"
                        fill="transparent"
                        stroke={item.color}
                        strokeWidth="16"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        pathLength="100"
                        className="transition-all duration-500 hover:opacity-80 cursor-pointer"
                      />
                    );
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
                <span className="text-xl font-extrabold text-[var(--ink-primary)]">{stats.totalCount}</span>
                <span className="text-[10px] text-[var(--ink-tertiary)] font-medium">TOTAL</span>
              </div>
            </div>

            {/* Donut Legend */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-sm">
              {stats.items.map((item) => (
                <div key={item.key} className="flex items-center gap-2 text-xs p-1.5 rounded-lg bg-[var(--canvas-inset)]/40 border border-[var(--border-subtle)]">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="font-medium text-[var(--ink-primary)] truncate flex-1">{item.label}</span>
                  <span className="text-[11px] font-bold text-[var(--ink-secondary)]">{item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Summary Table */}
      <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden bg-[var(--canvas-default)]">
        <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--canvas-inset)]/50 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
          Category Summary
        </div>
        <div className="divide-y divide-[var(--border-subtle)] text-xs">
          {stats.items.map((item) => (
            <div key={item.key} className="px-4 py-2.5 flex items-center justify-between hover:bg-[var(--surface-hover)]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="font-medium text-[var(--ink-primary)]">{item.label}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-[var(--ink-secondary)] font-mono">{item.count} items</span>
                <span className="font-semibold text-[var(--ink-primary)] w-12 text-right">{item.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
