"use client";

import React, { useState } from "react";
import {
  X,
  Table,
  Kanban,
  BarChart3,
  Calendar,
  Grid,
  LayoutGrid,
  Check,
  Sparkles,
} from "lucide-react";
import { Button } from "../button";
import { DataTableColumn, DataViewConfig, DataViewType } from "./types";

export interface ViewBuilderModalProps<T extends Record<string, any>> {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: DataViewConfig) => void | Promise<void>;
  initialConfig?: DataViewConfig | null;
  columns: DataTableColumn<T>[];
  groupByOptions?: { label: string; field: string }[];
  dateFieldOptions?: { label: string; field: string }[];
  numericFieldOptions?: { label: string; field: string }[];
}

const VIEW_TYPE_OPTIONS: {
  type: DataViewType;
  label: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    type: "table",
    label: "Table",
    description: "High-density data table with sorting, resizing and column controls.",
    icon: Table,
  },
  {
    type: "kanban",
    label: "Kanban",
    description: "Visual stage board with drag-and-drop between columns.",
    icon: Kanban,
  },
  {
    type: "chart",
    label: "Chart",
    description: "Visual distribution bars, donut breakdowns and metric summaries.",
    icon: BarChart3,
  },
  {
    type: "timeline",
    label: "Timeline",
    description: "Chronological sequence grouped into smart date buckets.",
    icon: Calendar,
  },
  {
    type: "grid",
    label: "Card Grid",
    description: "Rich visual cards showing key properties and avatars.",
    icon: Grid,
  },
  {
    type: "tile",
    label: "Square Tiles",
    description: "Compact high-density square widgets for quick scanning.",
    icon: LayoutGrid,
  },
];

export function ViewBuilderModal<T extends Record<string, any>>({
  isOpen,
  onClose,
  onSave,
  initialConfig,
  columns,
  groupByOptions,
  dateFieldOptions,
  numericFieldOptions,
}: ViewBuilderModalProps<T>) {
  const [name, setName] = useState(initialConfig?.name || "");
  const [viewType, setViewType] = useState<DataViewType>(initialConfig?.viewType || "table");
  const [groupByField, setGroupByField] = useState(
    initialConfig?.groupByField || (groupByOptions?.[0]?.field ?? "status")
  );
  const [dateField, setDateField] = useState(
    initialConfig?.dateField || (dateFieldOptions?.[0]?.field ?? "created_at")
  );
  const [metricField, setMetricField] = useState(
    initialConfig?.chartConfig?.metricField || (numericFieldOptions?.[0]?.field ?? "")
  );
  const [aggregationType, setAggregationType] = useState<"count" | "sum" | "avg" | "min" | "max">(
    initialConfig?.chartConfig?.aggregationType || "count"
  );
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    initialConfig?.visibleColumns || columns.filter((c) => !c.defaultHidden).map((c) => c.id)
  );
  const [isDefault, setIsDefault] = useState(initialConfig?.isDefault || false);
  const [isShared, setIsShared] = useState(initialConfig?.isShared ?? true);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const toggleColumn = (id: string) => {
    setVisibleColumns((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      const config: DataViewConfig = {
        id: initialConfig?.id || "view_" + Date.now(),
        name: name.trim(),
        viewType,
        isDefault,
        isShared,
        groupByField: viewType === "kanban" || viewType === "chart" ? groupByField : undefined,
        dateField: viewType === "timeline" ? dateField : undefined,
        visibleColumns,
        chartConfig:
          viewType === "chart"
            ? {
                xAxisField: groupByField,
                metricField: metricField || undefined,
                aggregationType,
                chartStyle: "bar",
              }
            : undefined,
        cardFields: visibleColumns,
      };

      await onSave(config);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[var(--surface-default)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--brand-subtle)] text-[var(--brand-primary)] flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                {initialConfig ? "Edit View" : "Create Custom View"}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Configure layout, grouping, and display parameters.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] p-1 rounded-lg hover:bg-[var(--surface-hover)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* View Name */}
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--ink-primary)]">View Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Won Opportunities, Tasks by Priority, Pipeline Chart"
              required
              className="w-full px-3 py-2 rounded-lg bg-[var(--canvas-default)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)] shadow-2xs"
            />
          </div>

          {/* View Type Grid */}
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--ink-primary)]">View Layout Style *</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {VIEW_TYPE_OPTIONS.map((opt) => {
                const isSelected = viewType === opt.type;
                const Icon = opt.icon;

                return (
                  <div
                    key={opt.type}
                    onClick={() => {
                      setViewType(opt.type);
                      if (!name) {
                        setName(opt.label + " View");
                      }
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 select-none ${
                      isSelected
                        ? "border-[var(--brand-primary)] bg-[var(--brand-subtle)]/40 ring-1 ring-[var(--brand-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--canvas-default)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`p-1.5 rounded-lg ${
                          isSelected
                            ? "bg-[var(--brand-primary)] text-white"
                            : "bg-[var(--surface-overlay)] text-[var(--ink-secondary)]"
                        }`}
                      >
                        <Icon size={16} />
                      </div>
                      {isSelected && <Check size={14} className="text-[var(--brand-primary)] font-bold" />}
                    </div>
                    <div>
                      <div className="font-semibold text-[var(--ink-primary)]">{opt.label}</div>
                      <div className="text-[10px] text-[var(--ink-secondary)] line-clamp-2 mt-0.5">
                        {opt.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* View Type Specific Settings */}
          {(viewType === "kanban" || viewType === "chart") && (
            <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-inset)]/50 space-y-3">
              <label className="font-semibold text-[var(--ink-primary)]">
                {viewType === "kanban" ? "Group Columns By" : "Category Dimension"}
              </label>
              <select
                value={groupByField}
                onChange={(e) => setGroupByField(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--canvas-default)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)] cursor-pointer"
              >
                {groupByOptions && groupByOptions.length > 0 ? (
                  groupByOptions.map((opt) => (
                    <option key={opt.field} value={opt.field}>
                      {opt.label}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="status">Status</option>
                    <option value="priority">Priority</option>
                    <option value="type">Type / Category</option>
                  </>
                )}
              </select>

              {viewType === "chart" && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="space-y-1">
                    <label className="font-medium text-[var(--ink-secondary)]">Metric Aggregation</label>
                    <select
                      value={aggregationType}
                      onChange={(e) => setAggregationType(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--canvas-default)] border border-[var(--border-subtle)] text-[var(--ink-primary)]"
                    >
                      <option value="count">Count of Items</option>
                      <option value="sum">Sum of Values</option>
                      <option value="avg">Average</option>
                    </select>
                  </div>

                  {aggregationType !== "count" && (
                    <div className="space-y-1">
                      <label className="font-medium text-[var(--ink-secondary)]">Numeric Field</label>
                      <select
                        value={metricField}
                        onChange={(e) => setMetricField(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--canvas-default)] border border-[var(--border-subtle)] text-[var(--ink-primary)]"
                      >
                        {numericFieldOptions?.map((opt) => (
                          <option key={opt.field} value={opt.field}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {viewType === "timeline" && (
            <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-inset)]/50 space-y-2">
              <label className="font-semibold text-[var(--ink-primary)]">Timeline Date Property</label>
              <select
                value={dateField}
                onChange={(e) => setDateField(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--canvas-default)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)] cursor-pointer"
              >
                {dateFieldOptions && dateFieldOptions.length > 0 ? (
                  dateFieldOptions.map((opt) => (
                    <option key={opt.field} value={opt.field}>
                      {opt.label}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="due_date">Due Date</option>
                    <option value="created_at">Created At</option>
                    <option value="occurred_at">Occurred At</option>
                  </>
                )}
              </select>
            </div>
          )}

          {/* Visible Columns / Fields Selector */}
          <div className="space-y-2 pt-1">
            <label className="font-semibold text-[var(--ink-primary)]">Visible Columns / Properties</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-inset)]/30">
              {columns.map((col) => {
                const checked = visibleColumns.includes(col.id);
                return (
                  <label
                    key={col.id}
                    className="flex items-center gap-2 p-1.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer text-xs select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleColumn(col.id)}
                      className="rounded text-[var(--brand-primary)] focus:ring-0 cursor-pointer"
                    />
                    <span className="truncate text-[var(--ink-primary)]">{col.header}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Flags */}
          <div className="flex items-center gap-6 pt-2 border-t border-[var(--border-subtle)]">
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="rounded text-[var(--brand-primary)] focus:ring-0 cursor-pointer"
              />
              <span>Set as default view for this page</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isShared}
                onChange={(e) => setIsShared(e.target.checked)}
                className="rounded text-[var(--brand-primary)] focus:ring-0 cursor-pointer"
              />
              <span>Share with teamspace</span>
            </label>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-subtle)]">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? "Saving..." : initialConfig ? "Save Changes" : "Create View"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
