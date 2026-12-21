"use client";

import React, { useState, useMemo } from "react";
import { Search, X, RotateCcw, Funnel } from "lucide-react";
import { cn } from "./utils";
import { Button } from "./button";
import { FilterDefinition, FilterValues, FilterPreset } from "./filter-factory/types";
import { FilterFactory } from "./filter-factory/filter-factory";
import { FilterChips } from "./filter-factory/filter-chips";
import { FilterOverlay } from "./filter-factory/filter-overlay";

export interface FilterToolbarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  onSearchSubmit?: (e: React.FormEvent) => void;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  onClear?: () => void;
  hasActiveFilters?: boolean;
  className?: string;

  // Unified Filter Overlay & Factory Integration
  storageKey?: string;
  filterDefinitions?: FilterDefinition[];
  filterValues?: FilterValues;
  onFilterChange?: (values: FilterValues) => void;
  filterPresets?: FilterPreset[];
  showFilterButton?: boolean;
  filterButtonLabel?: string;
  totalItemCount?: number;
  filteredItemCount?: number;
}

export function FilterToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search records...",
  onSearchSubmit,
  children,
  actions,
  onClear,
  hasActiveFilters,
  className,
  storageKey,
  filterDefinitions,
  filterValues = {},
  onFilterChange,
  filterPresets,
  showFilterButton = true,
  filterButtonLabel = "Filters",
  totalItemCount,
  filteredItemCount,
}: FilterToolbarProps) {
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);

  // Derive filter definitions from storageKey or props
  const resolvedDefinitions = useMemo(() => {
    if (filterDefinitions && filterDefinitions.length > 0) return filterDefinitions;
    if (storageKey) return FilterFactory.getFiltersForPage(storageKey);
    return [];
  }, [filterDefinitions, storageKey]);

  // Derive presets
  const resolvedPresets = useMemo(() => {
    if (filterPresets && filterPresets.length > 0) return filterPresets;
    if (storageKey) return FilterFactory.getPresetsForPage(storageKey);
    return [];
  }, [filterPresets, storageKey]);

  // Count active filters in filterValues
  const activeCount = useMemo(() => {
    return Object.entries(filterValues).filter(([_, val]) => {
      if (val === undefined || val === null || val === "" || val === "all") return false;
      if (Array.isArray(val) && val.length === 0) return false;
      if (typeof val === "object") {
        const obj = val as Record<string, any>;
        return Object.values(obj).some((v) => v !== undefined && v !== null && v !== "");
      }
      return true;
    }).length;
  }, [filterValues]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(e);
    }
  };

  const handleRemoveFilter = (fieldId: string) => {
    if (onFilterChange) {
      const next = { ...filterValues };
      delete next[fieldId];
      onFilterChange(next);
    }
  };

  const handleClearAllFilters = () => {
    if (onFilterChange) {
      onFilterChange({});
    }
    if (onClear) {
      onClear();
    }
  };

  const hasAnyActiveFilters = Boolean(hasActiveFilters || activeCount > 0 || search);

  return (
    <div className={cn("flex flex-col gap-2 w-full", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 w-full">
        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2 flex-1 min-w-0 ">
          {onSearchChange !== undefined && (
            <div className="relative min-w-[160px] sm:min-w-[220px] max-w-xs ">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-tertiary)] pointer-events-none"
              />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={search || ""}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full h-8 pl-8 pr-7 text-xs rounded-xl bg-[var(--canvas-inset)] border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--border-subtle)] focus:ring-1 focus:ring-[var(--border-subtle)] focus:bg-[var(--surface-hover)] text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] p-0.5 rounded cursor-pointer"
                  title="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          {/* Unified Filter Button (when definitions exist) */}
          {showFilterButton && resolvedDefinitions.length > 0 && (
            <button
              type="button"
              onClick={() => setIsOverlayOpen(true)}
              className={`h-8 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors select-none active:scale-95 border ${activeCount > 0
                ? "bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]"
                : "bg-[var(--canvas-inset)] text-[var(--ink-secondary)] border-[var(--border-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] hover:border-[var(--border-tertiary)]"
                }`}
            >
              <Funnel size={13} className={activeCount > 0 ? "text-white" : "text-[var(--brand-primary)]"} />
              <span>{filterButtonLabel}</span>
              {activeCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/25 text-white font-bold">
                  {activeCount}
                </span>
              )}
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {children}

            {hasAnyActiveFilters && onClear && !onFilterChange && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClear}
                className="h-8 px-2 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] gap-1"
              >
                <RotateCcw size={11} />
                <span>Clear</span>
              </Button>
            )}
          </div>
        </form>

        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>

      {/* Render Filter Chips when active filters exist */}
      {onFilterChange && activeCount > 0 && (
        <FilterChips
          filters={resolvedDefinitions}
          values={filterValues}
          onRemove={handleRemoveFilter}
          onClearAll={handleClearAllFilters}
        />
      )}

      {/* Unified Context-Specific Filter Overlay Modal/Drawer */}
      {resolvedDefinitions.length > 0 && (
        <FilterOverlay
          isOpen={isOverlayOpen}
          onClose={() => setIsOverlayOpen(false)}
          filters={resolvedDefinitions}
          values={filterValues}
          onChange={(newValues) => {
            if (onFilterChange) onFilterChange(newValues);
          }}
          presets={resolvedPresets}
          totalItemCount={totalItemCount}
          filteredItemCount={filteredItemCount}
        />
      )}
    </div>
  );
}
