"use client";

import React, { useMemo } from "react";
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Circle,
  Tag,
} from "lucide-react";
import { DataTableColumn, DataViewConfig } from "../types";

export interface TimelineViewProps<T extends Record<string, any>> {
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
  config: DataViewConfig;
  dateFieldOptions?: { label: string; field: string }[];
  titleField?: string;
  subtitleField?: string;
  emptyState?: React.ReactNode;
}

export function TimelineView<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  onRowClick,
  config,
  dateFieldOptions,
  titleField,
  subtitleField,
  emptyState,
}: TimelineViewProps<T>) {
  // Determine date field
  const dateField =
    config.dateField ||
    (dateFieldOptions && dateFieldOptions.length > 0
      ? dateFieldOptions[0].field
      : columns.find((c) => c.isDate || c.id === "due_date" || c.id === "created_at" || c.id === "occurred_at")
          ?.id || "created_at");

  // Group items by time bucket
  const timelineGroups = useMemo(() => {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const tomorrowMidnight = todayMidnight + 86400000;
    const weekMidnight = todayMidnight + 7 * 86400000;

    const buckets: Record<
      string,
      { label: string; tone: "danger" | "amber" | "indigo" | "neutral"; items: { item: T; date: Date }[] }
    > = {
      overdue: { label: "Overdue", tone: "danger", items: [] },
      today: { label: "Today", tone: "indigo", items: [] },
      tomorrow: { label: "Tomorrow", tone: "amber", items: [] },
      this_week: { label: "This Week", tone: "indigo", items: [] },
      upcoming: { label: "Upcoming", tone: "neutral", items: [] },
      past: { label: "Older / Recorded", tone: "neutral", items: [] },
    };

    data.forEach((item) => {
      const rawDate = item[dateField];
      if (!rawDate) {
        buckets.upcoming.items.push({ item, date: new Date() });
        return;
      }

      const d = new Date(rawDate);
      if (isNaN(d.getTime())) {
        buckets.upcoming.items.push({ item, date: new Date() });
        return;
      }

      const itemTime = d.getTime();
      const isCompleted = item.status === "completed" || item.status === "won" || item.status === "closed";

      if (itemTime < todayMidnight) {
        if (!isCompleted && dateField === "due_date") {
          buckets.overdue.items.push({ item, date: d });
        } else {
          buckets.past.items.push({ item, date: d });
        }
      } else if (itemTime < tomorrowMidnight) {
        buckets.today.items.push({ item, date: d });
      } else if (itemTime < tomorrowMidnight + 86400000) {
        buckets.tomorrow.items.push({ item, date: d });
      } else if (itemTime < weekMidnight) {
        buckets.this_week.items.push({ item, date: d });
      } else {
        buckets.upcoming.items.push({ item, date: d });
      }
    });

    // Return only non-empty groups, sorted chronologically
    return Object.entries(buckets)
      .filter(([_, group]) => group.items.length > 0)
      .map(([key, group]) => ({
        key,
        ...group,
        items: group.items.sort((a, b) => a.date.getTime() - b.date.getTime()),
      }));
  }, [data, dateField]);

  if (data.length === 0 && !loading) {
    return (
      <div className="p-12">
        {emptyState || (
          <div className="text-center py-12 text-[var(--ink-tertiary)] text-xs">
            No records found for timeline view.
          </div>
        )}
      </div>
    );
  }

  const getCardTitle = (item: T) => {
    if (titleField && item[titleField]) return String(item[titleField]);
    return item.title || item.name || item.subject || item.label || `Record #${item.id?.slice?.(0, 8) || ""}`;
  };

  const getCardSubtitle = (item: T) => {
    if (subtitleField && item[subtitleField]) return String(item[subtitleField]);
    return item.description || item.company_name || item.email || item.notes || "";
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-8">
      {timelineGroups.map((group) => (
        <div key={group.key} className="space-y-3">
          {/* Group Header Badge */}
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                group.tone === "danger"
                  ? "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                  : group.tone === "amber"
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                  : group.tone === "indigo"
                  ? "bg-[var(--brand-primary)] text-white shadow-2xs"
                  : "bg-[var(--surface-overlay)] text-[var(--ink-secondary)] border border-[var(--border-subtle)]"
              }`}
            >
              {group.label}
            </span>
            <span className="text-xs text-[var(--ink-tertiary)]">({group.items.length})</span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          {/* Timeline Spine & Cards */}
          <div className="relative pl-6 border-l-2 border-[var(--border-subtle)] space-y-3 ml-3">
            {group.items.map(({ item, date }, idx) => {
              const title = getCardTitle(item);
              const subtitle = getCardSubtitle(item);

              return (
                <div key={item.id || idx} className="relative group">
                  {/* Timeline Dot */}
                  <div
                    className={`absolute -left-[31px] top-3.5 w-3 h-3 rounded-full border-2 border-[var(--canvas-default)] transition-colors ${
                      group.tone === "danger"
                        ? "bg-red-500"
                        : group.tone === "amber"
                        ? "bg-amber-500"
                        : "bg-[var(--brand-primary)]"
                    }`}
                  />

                  {/* Card Body */}
                  <div
                    onClick={() => onRowClick?.(item)}
                    className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-default)] hover:border-[var(--brand-primary)]/60 shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-primary)] transition-colors">
                          {title}
                        </span>

                        {item.priority && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase bg-[var(--surface-overlay)] text-[var(--ink-secondary)]">
                            {item.priority}
                          </span>
                        )}

                        {item.status && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase bg-[var(--brand-subtle)] text-[var(--brand-primary)]">
                            {item.status}
                          </span>
                        )}
                      </div>

                      {subtitle && (
                        <p className="text-xs text-[var(--ink-secondary)] line-clamp-1 truncate">
                          {subtitle}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[var(--ink-tertiary)] shrink-0">
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {date.toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <ChevronRight
                        size={14}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--brand-primary)]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
