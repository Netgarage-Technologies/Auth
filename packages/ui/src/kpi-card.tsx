"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  GripVertical,
  SlidersHorizontal,
  X,
  RotateCcw,
  Check,
  Plus,
  Eye,
  EyeOff,
  Move,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { cn } from "./utils";

export type KpiTone =
  | "default"
  | "primary"
  | "indigo"
  | "success"
  | "emerald"
  | "warning"
  | "amber"
  | "danger"
  | "rose"
  | "purple"
  | "violet"
  | "neutral";

export interface KpiTrend {
  value: string | number;
  isPositive?: boolean;
  label?: string;
}

export interface KpiCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: React.ReactNode;
  value: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: KpiTone;
  trend?: KpiTrend;
  badge?: React.ReactNode;
  loading?: boolean;
  href?: string;
  valueClassName?: string;
  dragHandle?: boolean;
  isDragging?: boolean;
}

const TONE_MAP: Record<
  string,
  {
    iconBg: string;
    iconText: string;
    valueText?: string;
  }
> = {
  default: {
    iconBg: "bg-[var(--canvas-subtle)]",
    iconText: "text-[var(--brand-primary)]",
  },
  primary: {
    iconBg: "bg-[var(--canvas-subtle)]",
    iconText: "text-[var(--brand-primary)]",
  },
  indigo: {
    iconBg: "bg-indigo-500/10",
    iconText: "text-indigo-600 dark:text-indigo-400",
    valueText: "text-indigo-600 dark:text-indigo-400",
  },
  success: {
    iconBg: "bg-emerald-500/10",
    iconText: "text-emerald-600 dark:text-emerald-400",
    valueText: "text-emerald-600 dark:text-emerald-400",
  },
  emerald: {
    iconBg: "bg-emerald-500/10",
    iconText: "text-emerald-600 dark:text-emerald-400",
    valueText: "text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    iconBg: "bg-amber-500/10",
    iconText: "text-amber-600 dark:text-amber-400",
    valueText: "text-amber-600 dark:text-amber-400",
  },
  amber: {
    iconBg: "bg-amber-500/10",
    iconText: "text-amber-600 dark:text-amber-400",
    valueText: "text-amber-600 dark:text-amber-400",
  },
  danger: {
    iconBg: "bg-rose-500/10",
    iconText: "text-rose-600 dark:text-rose-400",
    valueText: "text-rose-600 dark:text-rose-400",
  },
  rose: {
    iconBg: "bg-rose-500/10",
    iconText: "text-rose-600 dark:text-rose-400",
    valueText: "text-rose-600 dark:text-rose-400",
  },
  purple: {
    iconBg: "bg-purple-500/10",
    iconText: "text-purple-600 dark:text-purple-400",
    valueText: "text-purple-600 dark:text-purple-400",
  },
  violet: {
    iconBg: "bg-purple-500/10",
    iconText: "text-purple-600 dark:text-purple-400",
    valueText: "text-purple-600 dark:text-purple-400",
  },
  neutral: {
    iconBg: "bg-[var(--canvas-subtle)]",
    iconText: "text-[var(--ink-secondary)]",
  },
};

export const KpiCard = React.forwardRef<HTMLDivElement, KpiCardProps>(
  (
    {
      title,
      value,
      description,
      icon,
      tone = "default",
      trend,
      badge,
      loading = false,
      href,
      className,
      valueClassName,
      children,
      onClick,
      dragHandle = false,
      isDragging = false,
      ...props
    },
    ref
  ) => {
    const toneConfig = TONE_MAP[tone] || TONE_MAP.default;

    const content = (
      <div
        ref={ref}
        onClick={onClick}
        className={cn(
          "group relative w-full min-w-0 min-h-[108px] sm:min-h-[114px] flex flex-col justify-between p-3.5 sm:p-4 rounded-xl border border-[var(--border-subtle)]/60 bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5 transition-all duration-200 select-none",
          (href || onClick) && "cursor-pointer",
          isDragging && "opacity-40 ring-2 ring-[var(--brand-primary)] shadow-[var(--shadow-lg)]",
          className
        )}
        {...props}
      >
        {/* Top Header: Title / DragHandle and Icon */}
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
            {dragHandle && (
              <div className="text-[var(--ink-tertiary)] opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing shrink-0 -ml-1">
                <GripVertical size={13} />
              </div>
            )}
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[var(--ink-tertiary)] leading-none truncate">
              {title}
            </span>
          </div>
          {icon && (
            <div
              className={cn(
                "w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs transition-transform duration-200 group-hover:scale-105 [&_svg]:w-3.5 [&_svg]:h-3.5 sm:[&_svg]:w-4 sm:[&_svg]:h-4",
                toneConfig.iconBg,
                toneConfig.iconText
              )}
            >
              {icon}
            </div>
          )}
        </div>

        {/* Middle Content: Value */}
        <div className="mt-2.5 flex-1 flex flex-col justify-center">
          {loading ? (
            <div className="h-7 w-20 bg-[var(--surface-hover)] animate-pulse rounded-md" />
          ) : (
            <span
              className={cn(
                "text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]",
                toneConfig.valueText,
                valueClassName
              )}
            >
              {value}
            </span>
          )}
        </div>

        {/* Footer: Trend and Description */}
        {!loading && (trend || description || badge) && (
          <div className="mt-2.5 flex items-center gap-1.5 flex-wrap text-[10px] sm:text-xs">
            {trend && (
              <div
                className={cn(
                  "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-semibold text-[10px] sm:text-[11px]",
                  trend.isPositive !== false
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                )}
              >
                {trend.isPositive !== false ? (
                  <TrendingUp size={10} className="shrink-0" />
                ) : (
                  <TrendingDown size={10} className="shrink-0" />
                )}
                <span>
                  {typeof trend.value === "number" && trend.value > 0 ? "+" : ""}
                  {trend.value}%
                </span>
              </div>
            )}

            {(trend?.label || description) && (
              <span className="text-[10px] sm:text-[11px] font-medium text-[var(--ink-tertiary)] truncate">
                {trend?.label ? trend.label : description}
              </span>
            )}

            {badge && <div className="ml-auto shrink-0">{badge}</div>}
          </div>
        )}

        {/* Extra children slot */}
        {children && (
          <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)]/40">
            {children}
          </div>
        )}
      </div>
    );

    if (href) {
      return (
        <Link href={href} className="block w-full min-w-0 h-full no-underline">
          {content}
        </Link>
      );
    }

    return content;
  }
);
KpiCard.displayName = "KpiCard";

export interface KpiGridProps extends React.HTMLAttributes<HTMLDivElement> {
  cols?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  children: React.ReactNode;
}

const COLS_MAP: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
  6: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6",
  7: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7",
  8: "grid-cols-2 sm:grid-cols-4 lg:grid-cols-8",
};

export function KpiGrid({ cols = 6, className, children, ...props }: KpiGridProps) {
  return (
    <div
      className={cn("grid gap-4 sm:gap-5 w-full items-stretch", COLS_MAP[cols] || COLS_MAP[6], className)}
      {...props}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Configurable & Movable KPI Grid
// ---------------------------------------------------------------------------

export interface KpiItemConfig {
  id: string;
  title: React.ReactNode;
  rawTitle?: string;
  value: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: KpiTone;
  trend?: KpiTrend;
  badge?: React.ReactNode;
  loading?: boolean;
  href?: string;
  defaultVisible?: boolean;
}

export interface ConfigurableKpiGridProps {
  storageKey: string;
  catalog: KpiItemConfig[];
  maxColumns?: 6 | 8;
  allowReorder?: boolean;
  allowConfigure?: boolean;
  showHeaderButton?: boolean;
  hideCustomizeButton?: boolean;
  customizerOpen?: boolean;
  onCustomizerOpenChange?: (open: boolean) => void;
  /** Controlled: when provided by parent (DB-backed), overrides internal localStorage state */
  showKpisOverride?: boolean;
  /** Called when user toggles show/hide KPIs so parent can persist to DB */
  onShowKpisChange?: (show: boolean) => void;
  className?: string;
}

export function KpiCustomizerButton({
  onClick,
  visibleCount,
  totalCount,
  className,
}: {
  onClick: () => void;
  visibleCount?: number;
  totalCount?: number;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs py-1 px-3 rounded-full border border-[var(--border-subtle)] shadow-2xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--surface-default)] hover:bg-[var(--surface-overlay)] transition-all cursor-pointer shrink-0",
        className
      )}
      title="Customize and reorder KPI metrics"
    >
      <SlidersHorizontal size={12} className="text-[var(--brand-primary)]" />
      <span>Customize KPIs</span>
      {typeof visibleCount === "number" && typeof totalCount === "number" && (
        <span className="text-[10px] font-mono text-[var(--ink-tertiary)] bg-[var(--canvas-subtle)] px-1.5 py-0.2 rounded-full ml-0.5 border border-[var(--border-subtle)]">
          {visibleCount}/{totalCount}
        </span>
      )}
    </button>
  );
}

export function ConfigurableKpiGrid({
  storageKey,
  catalog,
  maxColumns = 6,
  allowReorder = true,
  allowConfigure = true,
  showHeaderButton = false,
  hideCustomizeButton = false,
  customizerOpen,
  onCustomizerOpenChange,
  showKpisOverride,
  onShowKpisChange,
  className,
}: ConfigurableKpiGridProps) {
  const [internalCustomizing, setInternalCustomizing] = useState(false);
  const isCustomizing = customizerOpen !== undefined ? customizerOpen : internalCustomizing;
  const setIsCustomizing = (val: boolean) => {
    if (onCustomizerOpenChange) {
      onCustomizerOpenChange(val);
    } else {
      setInternalCustomizing(val);
    }
  };

  // Show/hide — controlled when parent provides showKpisOverride (DB-backed),
  // otherwise falls back to internal localStorage state.
  const isControlled = showKpisOverride !== undefined;
  const [internalShowKpis, setInternalShowKpis] = useState(true);

  // Load from localStorage only in uncontrolled mode
  useEffect(() => {
    if (isControlled) return;
    try {
      const saved = localStorage.getItem(`netgarage_kpi_${storageKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.showKpis === "boolean") {
          setInternalShowKpis(parsed.showKpis);
        }
      }
    } catch {
      // ignore
    }
  }, [storageKey, isControlled]);

  const showKpis = isControlled ? showKpisOverride! : internalShowKpis;

  const toggleShowKpis = () => {
    const next = !showKpis;
    if (isControlled) {
      // Delegate to parent — parent owns DB persistence
      onShowKpisChange?.(next);
    } else {
      // Uncontrolled: manage locally in localStorage
      setInternalShowKpis(next);
      try {
        const saved = localStorage.getItem(`netgarage_kpi_${storageKey}`);
        const parsed = saved ? JSON.parse(saved) : {};
        localStorage.setItem(
          `netgarage_kpi_${storageKey}`,
          JSON.stringify({ ...parsed, showKpis: next })
        );
      } catch {
        // ignore
      }
    }
  };

  const [visibleIds, setVisibleIds] = useState<string[]>(() => {
    const explicitlyVisible = catalog.filter((item) => item.defaultVisible === true).map((item) => item.id);
    if (explicitlyVisible.length > 0) return explicitlyVisible.slice(0, 4);
    return catalog.slice(0, 4).map((item) => item.id);
  });

  const [itemOrder, setItemOrder] = useState<string[]>(() => {
    return catalog.map((item) => item.id);
  });

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Load saved preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`netgarage_kpi_${storageKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.visibleIds)) {
          const validVisible = parsed.visibleIds.filter((id: string) =>
            catalog.some((item) => item.id === id)
          );
          if (validVisible.length > 0) setVisibleIds(validVisible);
        } else if (Array.isArray(parsed.visible)) {
          const validVisible = parsed.visible.filter((id: string) =>
            catalog.some((item) => item.id === id)
          );
          if (validVisible.length > 0) setVisibleIds(validVisible);
        }
        if (Array.isArray(parsed.itemOrder)) {
          const validOrder = parsed.itemOrder.filter((id: string) =>
            catalog.some((item) => item.id === id)
          );
          const missing = catalog
            .filter((item) => !validOrder.includes(item.id))
            .map((item) => item.id);
          setItemOrder([...validOrder, ...missing]);
        } else if (Array.isArray(parsed.order)) {
          const validOrder = parsed.order.filter((id: string) =>
            catalog.some((item) => item.id === id)
          );
          const missing = catalog
            .filter((item) => !validOrder.includes(item.id))
            .map((item) => item.id);
          setItemOrder([...validOrder, ...missing]);
        }
      } else {
        const explicitlyVisible = catalog.filter((item) => item.defaultVisible === true).map((item) => item.id);
        const defaultVisible = (explicitlyVisible.length > 0 ? explicitlyVisible : catalog.map((item) => item.id)).slice(0, 4);
        setVisibleIds(defaultVisible);
      }
    } catch {
      // fallback
    }
  }, [storageKey, catalog]);

  const savePreferences = (newVisible: string[], newOrder: string[]) => {
    setVisibleIds(newVisible);
    setItemOrder(newOrder);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          `netgarage_kpi_${storageKey}`,
          JSON.stringify({ visibleIds: newVisible, itemOrder: newOrder, visible: newVisible, order: newOrder })
        );
      } catch (e) {
        // ignore
      }
    }
  };

  const handleToggle = (id: string) => {
    const next = visibleIds.includes(id)
      ? visibleIds.filter((v: string) => v !== id)
      : [...visibleIds, id];
    savePreferences(next, itemOrder);
  };

  const handleReset = () => {
    const explicitlyVisible = catalog
      .filter((item) => item.defaultVisible === true)
      .map((item) => item.id);
    const defaultVisible = (explicitlyVisible.length > 0 ? explicitlyVisible : catalog.map((item) => item.id)).slice(0, 4);
    const defaultOrder = catalog.map((item) => item.id);
    savePreferences(defaultVisible, defaultOrder);
  };

  const handleMove = (id: string, direction: "up" | "down") => {
    const currentIndex = itemOrder.indexOf(id);
    if (currentIndex === -1) return;
    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= itemOrder.length) return;

    const newOrder = [...itemOrder];
    const [moved] = newOrder.splice(currentIndex, 1);
    newOrder.splice(targetIndex, 0, moved);
    savePreferences(visibleIds, newOrder);
  };

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggingId(id);
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverId !== targetId) {
      setDragOverId(targetId);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggingId;
    if (sourceId && sourceId !== targetId) {
      const newOrder = [...itemOrder];
      const sourceIndex = newOrder.indexOf(sourceId);
      const targetIndex = newOrder.indexOf(targetId);
      if (sourceIndex !== -1 && targetIndex !== -1) {
        newOrder.splice(sourceIndex, 1);
        newOrder.splice(targetIndex, 0, sourceId);
        savePreferences(visibleIds, newOrder);
      }
    }
    setDraggingId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  // Sorted & Filtered visible items
  const catalogMap = React.useMemo(() => {
    return new Map(catalog.map((item) => [item.id, item]));
  }, [catalog]);

  const orderedVisibleItems = React.useMemo(() => {
    return itemOrder
      .filter((id: string) => visibleIds.includes(id))
      .map((id: string) => catalogMap.get(id))
      .filter(Boolean) as KpiItemConfig[];
  }, [itemOrder, visibleIds, catalogMap]);

  return (
    <div className={cn("relative w-full", className)}>
      {/* Header row: Customize KPIs + Show/Hide toggle */}
      {allowConfigure && !hideCustomizeButton && (
        <button
          type="button"
          onClick={() => setIsCustomizing(true)}
          className="absolute -top-2 right-1 flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)] hover:scale-102 active:scale-98 transition-all cursor-pointer select-none"
          title="Configure KPI cards"
        >
          <SlidersHorizontal size={10} />
          <span>Customize KPIs</span>
        </button>
      )}

      {/* Card grid — collapsed when showKpis is false */}
      {showKpis ? (
        <>
          <div
            className={cn(
              "grid gap-2.5 sm:gap-3 w-full items-stretch",
              maxColumns === 8
                ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-8"
                : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
            )}
          >
            {orderedVisibleItems.map((item) => {
              const isCurrentDragOver = dragOverId === item.id && draggingId !== item.id;
              return (
                <div
                  key={item.id}
                  draggable={allowReorder}
                  onDragStart={(e) => handleDragStart(e, item.id)}
                  onDragOver={(e) => handleDragOver(e, item.id)}
                  onDrop={(e) => handleDrop(e, item.id)}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    "relative transition-transform duration-150",
                    allowReorder && "cursor-grab active:cursor-grabbing",
                    isCurrentDragOver && "scale-[1.02] ring-2 ring-[var(--brand-primary)] rounded-xl md:rounded-2xl"
                  )}
                >
                  <KpiCard
                    title={item.title}
                    value={item.value}
                    description={item.description}
                    icon={item.icon}
                    tone={item.tone}
                    trend={item.trend}
                    badge={item.badge}
                    loading={item.loading}
                    href={item.href}
                    dragHandle={allowReorder}
                    isDragging={draggingId === item.id}
                  />
                </div>
              );
            })}

            {/* Empty slot placeholder to add more when fewer than max are shown */}
            {allowConfigure && orderedVisibleItems.length < maxColumns && (
              <button
                type="button"
                onClick={() => setIsCustomizing(true)}
                className="w-full min-h-[108px] sm:min-h-[114px] flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl md:rounded-2xl bg-[var(--surface-default)]/40 hover:bg-[var(--surface-default)] border border-dashed border-[var(--border-subtle)] text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)] transition-all duration-200 cursor-pointer group"
              >
                <div className="w-7 h-7 rounded-lg bg-[var(--canvas-subtle)] text-[var(--ink-secondary)] group-hover:text-[var(--brand-primary)] group-hover:scale-105 flex items-center justify-center transition-all">
                  <Plus size={14} />
                </div>
                <span className="text-[11px] font-medium">Add Metric</span>
              </button>
            )}
          </div>
        </>
      ) : null}

      {/* Customize Metrics Modal Slide-over */}
      {isCustomizing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-[var(--surface-default)] shadow-[var(--shadow-xl)] p-6 space-y-5 animate-in zoom-in-95 duration-200 relative max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink-primary)]">
                  Customize KPI Grid
                </h3>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  Select metrics and arrange their slot position in the {maxColumns}-column layout.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomizing(false)}
                className="w-8 h-8 rounded-xl bg-[var(--canvas-subtle)] hover:bg-[var(--surface-overlay)] text-[var(--ink-secondary)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* View Preferences */}
            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-tertiary)] px-1 mb-2">View Preferences</p>
              <div className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-[var(--canvas-subtle)]/70">
                <div>
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">Show KPI cards</p>
                  <p className="text-[11px] text-[var(--ink-tertiary)] mt-0.5">Display metric cards above the data table</p>
                </div>
                <button
                  type="button"
                  onClick={toggleShowKpis}
                  style={{ width: 40, height: 22 }}
                  className={cn(
                    "relative rounded-full transition-colors duration-200 shrink-0 cursor-pointer focus:outline-none",
                    showKpis ? "bg-[var(--brand-primary)]" : "bg-[var(--border-subtle)]"
                  )}
                  title={showKpis ? "Hide KPI cards" : "Show KPI cards"}
                >
                  <span
                    style={{ width: 16, height: 16, top: 3, left: 3 }}
                    className={cn(
                      "absolute rounded-full bg-white shadow transition-transform duration-200",
                      showKpis ? "translate-x-[18px]" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Metrics List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 py-1">
              {itemOrder.map((id: string, index: number) => {
                const item = catalogMap.get(id);
                if (!item) return null;
                const isVisible = visibleIds.includes(id);

                return (
                  <div
                    key={id}
                    className={cn(
                      "flex items-center justify-between gap-3 p-3.5 rounded-2xl transition-all duration-150",
                      isVisible
                        ? "bg-[var(--canvas-subtle)]/70 text-[var(--ink-primary)] shadow-[var(--shadow-xs)]"
                        : "bg-[var(--surface-default)] text-[var(--ink-tertiary)] opacity-60"
                    )}
                  >
                    {/* Left: Checkbox + Icon + Title */}
                    <div
                      onClick={() => handleToggle(id)}
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer select-none"
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-lg flex items-center justify-center transition-colors text-white",
                          isVisible ? "bg-[var(--brand-primary)]" : "bg-[var(--border-subtle)]"
                        )}
                      >
                        {isVisible && <Check size={12} strokeWidth={3} />}
                      </div>

                      {item.icon && (
                        <div className="w-7 h-7 rounded-lg bg-[var(--surface-default)] text-[var(--ink-secondary)] flex items-center justify-center shrink-0 shadow-[var(--shadow-xs)]">
                          {item.icon}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">
                          {item.rawTitle || (typeof item.title === "string" ? item.title : id)}
                        </p>
                        {item.description && (
                          <p className="text-[10px] text-[var(--ink-tertiary)] truncate">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Reorder Up/Down buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMove(id, "up")}
                        className="w-7 h-7 rounded-lg bg-[var(--surface-default)] hover:bg-[var(--surface-overlay)] disabled:opacity-30 text-[var(--ink-secondary)] flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                        title="Move Up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={index === itemOrder.length - 1}
                        onClick={() => handleMove(id, "down")}
                        className="w-7 h-7 rounded-lg bg-[var(--surface-default)] hover:bg-[var(--surface-overlay)] disabled:opacity-30 text-[var(--ink-secondary)] flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                        title="Move Down"
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Reset to Defaults</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCustomizing(false)}
                className="px-5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold shadow-[var(--shadow-xs)] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
