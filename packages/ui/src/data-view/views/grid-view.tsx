"use client";

import React, { useMemo } from "react";
import {
  MoreVertical,
  CheckSquare,
  Square,
  Building2,
  User,
  ExternalLink,
  DollarSign,
  Calendar,
} from "lucide-react";
import { DataTableColumn, DataViewConfig } from "../types";

export interface GridViewProps<T extends Record<string, any>> {
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onRowClick?: (row: T) => void;
  config: DataViewConfig;
  titleField?: string;
  subtitleField?: string;
  isTileMode?: boolean;
  emptyState?: React.ReactNode;
}

export function GridView<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  selectedIds,
  onToggleSelect,
  onRowClick,
  config,
  titleField,
  subtitleField,
  isTileMode = false,
  emptyState,
}: GridViewProps<T>) {
  // Determine visible fields for cards
  const displayColumns = useMemo(() => {
    if (config.cardFields && config.cardFields.length > 0) {
      const set = new Set(config.cardFields);
      return columns.filter((c) => set.has(c.id));
    }
    return columns.filter((c) => !c.defaultHidden).slice(0, 4);
  }, [columns, config.cardFields]);

  if (data.length === 0 && !loading) {
    return (
      <div className="p-12">
        {emptyState || (
          <div className="text-center py-12 text-[var(--ink-tertiary)] text-xs">
            No records found for {isTileMode ? "tile" : "grid"} view.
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
    <div className="p-4 sm:p-6 select-text">
      <div
        className={`grid gap-4 ${
          isTileMode
            ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        }`}
      >
        {data.map((item, idx) => {
          const rowId = item.id || `card_${idx}`;
          const isSelected = selectedIds.has(rowId);
          const title = getCardTitle(item);
          const subtitle = getCardSubtitle(item);

          if (isTileMode) {
            return (
              <div
                key={rowId}
                onClick={() => onRowClick?.(item)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between aspect-square group shadow-2xs hover:shadow-xs ${
                  isSelected
                    ? "border-[var(--brand-primary)] bg-[var(--brand-subtle)]/30 ring-1 ring-[var(--brand-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--canvas-default)] hover:border-[var(--brand-primary)]/50"
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="w-8 h-8 rounded-lg bg-[var(--surface-overlay)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-primary)] font-bold text-xs uppercase shrink-0">
                    {title.charAt(0)}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(rowId);
                    }}
                    className="text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)]"
                  >
                    {isSelected ? (
                      <CheckSquare size={14} className="text-[var(--brand-primary)]" />
                    ) : (
                      <Square size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </button>
                </div>

                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-[var(--ink-primary)] line-clamp-1 truncate group-hover:text-[var(--brand-primary)] transition-colors">
                    {title}
                  </h4>
                  {subtitle && (
                    <p className="text-[10px] text-[var(--ink-secondary)] line-clamp-1 truncate">
                      {subtitle}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)]/60 flex items-center justify-between text-[10px] text-[var(--ink-tertiary)]">
                  <span className="capitalize truncate">{item.status || item.type || "Active"}</span>
                  {item.amount !== undefined && (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      ${Number(item.amount).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            );
          }

          // Full Grid Card
          return (
            <div
              key={rowId}
              onClick={() => onRowClick?.(item)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group shadow-2xs hover:shadow-xs ${
                isSelected
                  ? "border-[var(--brand-primary)] bg-[var(--brand-subtle)]/20 ring-2 ring-[var(--brand-primary)]/20"
                  : "border-[var(--border-subtle)] bg-[var(--canvas-default)] hover:border-[var(--brand-primary)]/50"
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[var(--surface-overlay)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-primary)] font-bold text-xs uppercase shrink-0">
                      {title.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-primary)] transition-colors truncate">
                        {title}
                      </h4>
                      {subtitle && (
                        <p className="text-[11px] text-[var(--ink-secondary)] truncate">
                          {subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(rowId);
                    }}
                    className="text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)] shrink-0"
                  >
                    {isSelected ? (
                      <CheckSquare size={15} className="text-[var(--brand-primary)]" />
                    ) : (
                      <Square size={15} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </button>
                </div>

                {/* Properties list */}
                <div className="space-y-1.5 my-3 pt-2 border-t border-[var(--border-subtle)]/60 text-xs">
                  {displayColumns.map((col) => {
                    let val: React.ReactNode = item[col.id];
                    if (col.cell) val = col.cell(item);
                    else if (col.accessorKey) val = item[col.accessorKey as string];

                    if (val === null || val === undefined || val === "") return null;

                    return (
                      <div key={col.id} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[var(--ink-tertiary)] font-medium truncate">{col.header}:</span>
                        <span className="text-[var(--ink-primary)] font-medium truncate">{val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5">
                  {item.priority && (
                    <span className="px-1.5 py-0.5 rounded font-semibold text-[10px] uppercase bg-[var(--surface-overlay)] text-[var(--ink-secondary)]">
                      {item.priority}
                    </span>
                  )}
                  {item.status && (
                    <span className="px-1.5 py-0.5 rounded font-semibold text-[10px] uppercase bg-[var(--brand-subtle)] text-[var(--brand-primary)]">
                      {item.status}
                    </span>
                  )}
                </div>

                {item.amount !== undefined && item.amount !== null && (
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ${Number(item.amount).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
