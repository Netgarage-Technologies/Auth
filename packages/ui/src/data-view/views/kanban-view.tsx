"use client";

import React, { useState, useMemo } from "react";
import {
  MoreVertical,
  Plus,
  ChevronDown,
  ChevronRight,
  GripVertical,
  DollarSign,
  Clock,
  Layers,
} from "lucide-react";
import { DataTableColumn, DataViewConfig } from "../types";

export interface KanbanViewProps<T extends Record<string, any>> {
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
  onItemMove?: (itemId: string, newGroup: string, item: T) => void | Promise<void>;
  config: DataViewConfig;
  groupByOptions?: {
    label: string;
    field: string;
    colors?: Record<string, string>;
    options?: (string | { key: string; label?: string; color?: string })[];
  }[];
  titleField?: string;
  subtitleField?: string;
  emptyState?: React.ReactNode;
}

export function KanbanView<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  onRowClick,
  onItemMove,
  config,
  groupByOptions,
  titleField,
  subtitleField,
  emptyState,
}: KanbanViewProps<T>) {
  // Determine grouping field
  const groupByField =
    config.groupByField ||
    (groupByOptions && groupByOptions.length > 0 ? groupByOptions[0].field : "status");

  // Drag and Drop state
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [collapsedColumns, setCollapsedColumns] = useState<Record<string, boolean>>({});

  const toggleColumnCollapse = (colKey: string) => {
    setCollapsedColumns((prev) => ({ ...prev, [colKey]: !prev[colKey] }));
  };

  // Group data into columns — Pre-populates all predefined columns from options/colors
  const kanbanColumns = useMemo(() => {
    const groups: Record<
      string,
      {
        key: string;
        label: string;
        items: T[];
        color?: string;
        totalAmount?: number;
      }
    > = {};

    // Check predefined groupBy option definitions
    const groupOpt = groupByOptions?.find((o) => o.field === groupByField);

    // 1. Pre-populate predefined columns if explicit options list is provided
    if (groupOpt?.options && groupOpt.options.length > 0) {
      groupOpt.options.forEach((opt) => {
        const key = typeof opt === "string" ? opt : opt.key;
        const label =
          typeof opt === "string"
            ? opt.charAt(0).toUpperCase() + opt.slice(1).replace(/_/g, " ")
            : opt.label || opt.key;
        const color =
          (typeof opt !== "string" && opt.color) ||
          groupOpt.colors?.[key] ||
          "#6366f1";

        groups[key] = {
          key,
          label,
          items: [],
          color,
          totalAmount: 0,
        };
      });
    } else if (groupOpt?.colors && Object.keys(groupOpt.colors).length > 0) {
      // 2. Pre-populate from colors keys (e.g. for stages or statuses)
      Object.entries(groupOpt.colors).forEach(([key, color]) => {
        const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ");
        groups[key] = {
          key,
          label,
          items: [],
          color: color || "#6366f1",
          totalAmount: 0,
        };
      });
    }

    // 3. Populate items into corresponding groups (and create any dynamic unassigned/unlisted groups)
    data.forEach((item) => {
      let rawVal = item[groupByField];
      if (rawVal === undefined || rawVal === null || rawVal === "") {
        rawVal = "Unassigned";
      }
      let key = String(rawVal);

      // Check if key matches an existing group directly or case-insensitively or by label
      if (!groups[key]) {
        const matchedGroupKey = Object.keys(groups).find(
          (k) =>
            k.toLowerCase() === key.toLowerCase() ||
            groups[k].label.toLowerCase() === key.toLowerCase()
        );
        if (matchedGroupKey) {
          key = matchedGroupKey;
        }
      }

      if (!groups[key]) {
        let label = key;
        if (typeof rawVal === "string") {
          label = rawVal.charAt(0).toUpperCase() + rawVal.slice(1).replace(/_/g, " ");
        }
        const color = groupOpt?.colors?.[key] || "#6366f1";
        groups[key] = {
          key,
          label,
          items: [],
          color,
          totalAmount: 0,
        };
      }
      groups[key].items.push(item);

      // Accumulate amount if available
      const amt = item.amount || item.value || item.total || item.total_amount;
      if (typeof amt === "number") {
        groups[key].totalAmount = (groups[key].totalAmount || 0) + amt;
      }
    });

    return Object.values(groups);
  }, [data, groupByField, groupByOptions]);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedItemId(id);
  };

  const handleDragEnd = () => {
    setDraggedItemId(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, colKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== colKey) {
      setDragOverColumn(colKey);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetColumnKey: string) => {
    e.preventDefault();
    const itemId = e.dataTransfer.getData("text/plain") || draggedItemId;
    setDraggedItemId(null);
    setDragOverColumn(null);

    if (!itemId) return;
    const item = data.find((d) => (d.id || d._id) === itemId);
    if (!item) return;

    if (String(item[groupByField]) === targetColumnKey) return; // Same column

    if (onItemMove) {
      await onItemMove(itemId, targetColumnKey, item);
    }
  };

  if (data.length === 0 && !loading && kanbanColumns.length === 0) {
    return (
      <div className="p-12">
        {emptyState || (
          <div className="text-center py-12 text-[var(--ink-tertiary)] text-xs">
            No records to display in Kanban view.
          </div>
        )}
      </div>
    );
  }

  // Derive card title and subtitle accessor
  const getCardTitle = (item: T) => {
    if (titleField && item[titleField]) return String(item[titleField]);
    return item.title || item.name || item.subject || item.label || `Item #${item.id?.slice?.(0, 8) || ""}`;
  };

  const getCardSubtitle = (item: T) => {
    if (subtitleField && item[subtitleField]) return String(item[subtitleField]);
    return item.description || item.company_name || item.email || item.notes || "";
  };

  return (
    <div className="w-full overflow-x-auto p-4 select-none">
      <div className="flex items-start gap-4 min-w-max pb-4">
        {kanbanColumns.map((col) => {
          const isCollapsed = collapsedColumns[col.key];
          const isDragTarget = dragOverColumn === col.key;

          return (
            <div
              key={col.key}
              onDragOver={(e) => handleDragOver(e, col.key)}
              onDrop={(e) => handleDrop(e, col.key)}
              className={`flex flex-col rounded-2xl border transition-all ${
                isCollapsed ? "w-14" : "w-80"
              } ${
                isDragTarget
                  ? "border-[var(--brand-primary)] bg-[var(--brand-subtle)]/20 ring-2 ring-[var(--brand-primary)]/20 shadow-md"
                  : "border-[var(--border-subtle)] bg-[var(--canvas-inset)]/40"
              }`}
            >
              {/* Column Header */}
              <div className="p-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 bg-[var(--canvas-default)] rounded-t-2xl">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: col.color || "var(--brand-primary)" }}
                  />
                  {!isCollapsed && (
                    <span className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                      {col.label}
                    </span>
                  )}
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[var(--surface-overlay)] text-[var(--ink-secondary)]">
                    {col.items.length}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {!isCollapsed && col.totalAmount !== undefined && col.totalAmount > 0 && (
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mr-1">
                      ${col.totalAmount.toLocaleString()}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleColumnCollapse(col.key)}
                    className="p-1 rounded text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    title={isCollapsed ? "Expand column" : "Collapse column"}
                  >
                    {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>
              </div>

              {/* Column Cards */}
              {!isCollapsed && (
                <div className="p-2.5 space-y-2.5 min-h-[350px] max-h-[calc(100vh-320px)] overflow-y-auto">
                  {col.items.length === 0 ? (
                    <div className="h-32 border-2 border-dashed border-[var(--border-subtle)] rounded-xl flex items-center justify-center text-[11px] text-[var(--ink-tertiary)]">
                      Drop items here
                    </div>
                  ) : (
                    col.items.map((item, idx) => {
                      const itemId = item.id || `card_${col.key}_${idx}`;
                      const title = getCardTitle(item);
                      const subtitle = getCardSubtitle(item);
                      const isDragging = draggedItemId === itemId;

                      return (
                        <div
                          key={itemId}
                          draggable
                          onDragStart={(e) => handleDragStart(e, itemId)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onRowClick?.(item)}
                          className={`p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-default)] shadow-2xs hover:shadow-sm hover:border-[var(--brand-primary)]/50 transition-all cursor-grab active:cursor-grabbing group ${
                            isDragging ? "opacity-30 scale-95 border-dashed" : ""
                          }`}
                        >
                          {/* Card Top */}
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-primary)] transition-colors line-clamp-2">
                              {title}
                            </h4>
                            <GripVertical
                              size={13}
                              className="text-[var(--ink-tertiary)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5"
                            />
                          </div>

                          {/* Subtitle */}
                          {subtitle && (
                            <p className="text-[11px] text-[var(--ink-secondary)] mt-1 line-clamp-2">
                              {subtitle}
                            </p>
                          )}

                          {/* Card Footer Badges & Metadata */}
                          <div className="flex items-center justify-between gap-1.5 mt-2.5 pt-2 border-t border-[var(--border-subtle)]/60 text-[10px] text-[var(--ink-tertiary)]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {item.priority && (
                                <span className="px-1.5 py-0.5 rounded font-medium bg-[var(--surface-overlay)] text-[var(--ink-secondary)] capitalize">
                                  {item.priority}
                                </span>
                              )}
                              {item.type || item.activity_type ? (
                                <span className="px-1.5 py-0.5 rounded font-medium bg-[var(--brand-subtle)] text-[var(--brand-primary)] capitalize">
                                  {item.type || item.activity_type}
                                </span>
                              ) : null}
                            </div>

                            {item.amount !== undefined && item.amount !== null && (
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                ${(item.amount as number).toLocaleString()}
                              </span>
                            )}
                            {item.due_date && (
                              <span className="flex items-center gap-0.5">
                                <Clock size={10} />
                                {new Date(item.due_date).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
