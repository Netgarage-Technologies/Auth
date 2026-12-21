"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Funnel,
  RotateCcw,
  Check,
  Calendar,
  DollarSign,
  Search,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import {
  FilterOverlayProps,
  FilterDefinition,
  FilterValues,
  FilterValue,
  DateRangeValue,
  NumberRangeValue,
} from "./types";

export function FilterOverlay({
  isOpen,
  onClose,
  title = "Filters",
  filters,
  values,
  onChange,
  onApply,
  onReset,
  presets = [],
  totalItemCount,
  filteredItemCount,
}: FilterOverlayProps) {
  // Local draft state while overlay is open
  const [draftValues, setDraftValues] = useState<FilterValues>(values);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSection, setActiveSection] = useState<string>("all");

  useEffect(() => {
    if (isOpen) {
      setDraftValues(values);
    }
  }, [isOpen, values]);

  // Group filters by section
  const sections = useMemo(() => {
    const map = new Map<string, FilterDefinition[]>();
    filters.forEach((f) => {
      const sec = f.section || "General";
      if (!map.has(sec)) map.set(sec, []);
      map.get(sec)!.push(f);
    });
    return Array.from(map.entries());
  }, [filters]);

  // Filtered definitions based on search query inside overlay
  const filteredDefinitions = useMemo(() => {
    return filters.filter((f) => {
      const matchSearch =
        !searchQuery ||
        f.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.options?.some((o) => o.label.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchSection = activeSection === "all" || (f.section || "General") === activeSection;
      return matchSearch && matchSection;
    });
  }, [filters, searchQuery, activeSection]);

  // Active filters count in draft
  const draftActiveCount = useMemo(() => {
    return Object.entries(draftValues).filter(([_, val]) => {
      if (val === undefined || val === null || val === "" || val === "all") return false;
      if (Array.isArray(val) && val.length === 0) return false;
      if (typeof val === "object") {
        const obj = val as Record<string, any>;
        return Object.values(obj).some((v) => v !== undefined && v !== null && v !== "");
      }
      return true;
    }).length;
  }, [draftValues]);

  const handleFieldChange = (fieldId: string, val: FilterValue) => {
    setDraftValues((prev) => ({
      ...prev,
      [fieldId]: val,
    }));
  };

  const handleClearAll = () => {
    setDraftValues({});
    if (onReset) onReset();
  };

  const handleApply = () => {
    onChange(draftValues);
    if (onApply) onApply(draftValues);
    onClose();
  };

  const handlePresetSelect = (presetValues: FilterValues) => {
    setDraftValues(presetValues);
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-30 overflow-hidden flex justify-end animate-in fade-in duration-200">
      {/* Soft Minimal Backdrop */}
      <div
        className="absolute inset-0 bg-black/10 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Flat, Soft, Borderless Slide-Over Drawer */}
      <div className="relative w-full max-w-sm sm:max-w-md bg-[var(--canvas-default)] text-[var(--ink-primary)] shadow-2xl flex flex-col h-full z-10 animate-in slide-in-from-right duration-200">
        {/* Flat Minimal Header */}
        <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-3 bg-[var(--canvas-default)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--brand-subtle)] text-[var(--brand-primary)] flex items-center justify-center">
              <Funnel size={15} />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-[var(--ink-primary)]">{title}</h3>
              <p className="text-[11px] text-[var(--ink-tertiary)]">
                {draftActiveCount > 0
                  ? `${draftActiveCount} active filter${draftActiveCount > 1 ? "s" : ""}`
                  : "Refine view criteria"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {draftActiveCount > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-[11px] font-medium h-7 px-2.5 rounded-lg text-[var(--ink-secondary)] hover:text-red-500 hover:bg-red-500/10 transition-colors flex items-center gap-1"
              >
                <RotateCcw size={11} />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-lg bg-[var(--canvas-inset)] hover:bg-[var(--surface-hover)] text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Flat Presets (if available) */}
        {presets.length > 0 && (
          <div className="px-5 py-2">
            <div className="flex items-center gap-1 text-[11px] text-[var(--ink-tertiary)] font-medium mb-1.5">
              <Sparkles size={11} className="text-amber-500" />
              <span>Presets</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetSelect(preset.values)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--canvas-inset)] hover:bg-[var(--brand-subtle)] text-[var(--ink-secondary)] hover:text-[var(--brand-primary)] transition-colors active:scale-98"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Flat Search & Section Segmented Tabs */}
        <div className="px-5 py-2.5 space-y-2">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-tertiary)]"
            />
            <input
              type="text"
              placeholder="Search filter criteria..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-3 text-xs rounded-xl bg-[var(--canvas-inset)] focus:outline-none focus:bg-[var(--surface-hover)] text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-colors border border-[var(--border-strong)]"
            />
          </div>

          {sections.length > 1 && (
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-xs p-1 rounded-xl bg-[var(--canvas-inset)]">
              <button
                type="button"
                onClick={() => setActiveSection("all")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${activeSection === "all"
                  ? "bg-[var(--surface-default)] text-[var(--brand-primary)]"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
                  }`}
              >
                All
              </button>
              {sections.map(([sec]) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setActiveSection(sec)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${activeSection === sec
                    ? "bg-[var(--surface-default)] text-[var(--brand-primary)]"
                    : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
                    }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Filter List Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4">
          {filteredDefinitions.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--ink-tertiary)]">
              No filter criteria matched "{searchQuery}"
            </div>
          ) : (
            filteredDefinitions.map((field) => {
              const currentValue = draftValues[field.id];

              return (
                <div key={field.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                      {field.icon}
                      <span>{field.label}</span>
                    </label>
                    {currentValue !== undefined &&
                      currentValue !== null &&
                      currentValue !== "" &&
                      (
                        <button
                          type="button"
                          onClick={() => handleFieldChange(field.id, undefined)}
                          className="text-[10px] text-[var(--ink-tertiary)] hover:text-red-500 font-medium transition-colors"
                        >
                          Clear
                        </button>
                      )}
                  </div>

                  {field.description && (
                    <p className="text-[11px] text-[var(--ink-tertiary)]">{field.description}</p>
                  )}

                  {/* Render by Filter Type */}
                  {/* 1. Flat Soft Pill Group & Multi-Select */}
                  {(field.type === "pill-group" || field.type === "multi-select") && field.options && (
                    <div className="flex flex-wrap gap-1.5">
                      {field.options.map((opt) => {
                        const selectedArr: (string | number)[] = Array.isArray(currentValue)
                          ? (currentValue as (string | number)[])
                          : typeof currentValue === "string" || typeof currentValue === "number"
                            ? [currentValue]
                            : [];
                        const isSelected = selectedArr.includes(opt.value);

                        return (
                          <button
                            key={String(opt.value)}
                            type="button"
                            onClick={() => {
                              const next: (string | number)[] = isSelected
                                ? selectedArr.filter((v) => v !== opt.value)
                                : [...selectedArr, opt.value];
                              handleFieldChange(field.id, next.length > 0 ? next : undefined);
                            }}
                            className={`px-3 py-1 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors select-none active:scale-95 ${isSelected
                              ? "bg-[var(--brand-primary)] text-white font-semibold"
                              : "bg-[var(--canvas-inset)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                              }`}
                          >
                            {isSelected && <Check size={12} className="text-white shrink-0" />}
                            <span>{opt.label}</span>
                            {opt.count !== undefined && (
                              <span className="text-[10px] opacity-75">({opt.count})</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* 2. Flat Single Select */}
                  {field.type === "select" && field.options && (
                    <div className="relative">
                      <select
                        value={String(currentValue || "all")}
                        onChange={(e) =>
                          handleFieldChange(
                            field.id,
                            e.target.value === "all" ? undefined : e.target.value
                          )
                        }
                        className="w-full h-8 px-3 text-xs rounded-xl bg-[var(--canvas-inset)] text-[var(--ink-primary)] focus:bg-[var(--surface-hover)] focus:outline-none border-0 appearance-none cursor-pointer"
                      >
                        <option value="all">All ({field.label})</option>
                        {field.options.map((opt) => (
                          <option key={String(opt.value)} value={String(opt.value)}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <ChevronRight size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-tertiary)] pointer-events-none rotate-90" />
                    </div>
                  )}

                  {/* 3. Flat Date Range */}
                  {(field.type === "date-range" || field.type === "date-preset") && (
                    <div className="space-y-2.5 bg-[var(--canvas-inset)]/50 p-3 rounded-xl">
                      {/* Presets */}
                      <div className="flex flex-wrap gap-1">
                        {[
                          { id: "today", label: "Today" },
                          { id: "this_week", label: "This Week" },
                          { id: "this_month", label: "This Month" },
                          { id: "last_30_days", label: "Last 30 Days" },
                        ].map((dp) => {
                          const dateVal = (currentValue || {}) as DateRangeValue;
                          const isSelected = dateVal.preset === dp.id;

                          return (
                            <button
                              key={dp.id}
                              type="button"
                              onClick={() => {
                                handleFieldChange(field.id, { preset: dp.id as any });
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors select-none ${isSelected
                                ? "bg-[var(--brand-primary)] text-white"
                                : "bg-[var(--surface-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                                }`}
                            >
                              {dp.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Custom Range Inputs */}
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <div>
                          <label className="text-[10px] font-semibold text-[var(--ink-tertiary)] block mb-0.5">
                            From
                          </label>
                          <input
                            type="date"
                            value={(currentValue as DateRangeValue)?.from || ""}
                            onChange={(e) => {
                              const curr = (currentValue || {}) as DateRangeValue;
                              handleFieldChange(field.id, {
                                ...curr,
                                from: e.target.value,
                                preset: undefined,
                              });
                            }}
                            className="w-full h-7 px-2.5 text-xs rounded-lg bg-[var(--surface-default)] text-[var(--ink-primary)] border-0 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-[var(--ink-tertiary)] block mb-0.5">
                            To
                          </label>
                          <input
                            type="date"
                            value={(currentValue as DateRangeValue)?.to || ""}
                            onChange={(e) => {
                              const curr = (currentValue || {}) as DateRangeValue;
                              handleFieldChange(field.id, {
                                ...curr,
                                to: e.target.value,
                                preset: undefined,
                              });
                            }}
                            className="w-full h-7 px-2.5 text-xs rounded-lg bg-[var(--surface-default)] text-[var(--ink-primary)] border-0 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4. Flat Number Range */}
                  {field.type === "number-range" && (
                    <div className="grid grid-cols-2 gap-2 bg-[var(--canvas-inset)]/50 p-3 rounded-xl">
                      <div>
                        <label className="text-[10px] font-semibold text-[var(--ink-tertiary)] block mb-0.5">
                          Min ({field.unit || "value"})
                        </label>
                        <input
                          type="number"
                          placeholder={field.min !== undefined ? String(field.min) : "Min"}
                          step={field.step || 1}
                          value={(currentValue as NumberRangeValue)?.min ?? ""}
                          onChange={(e) => {
                            const curr = (currentValue || {}) as NumberRangeValue;
                            const minVal = e.target.value ? Number(e.target.value) : undefined;
                            handleFieldChange(field.id, { ...curr, min: minVal });
                          }}
                          className="w-full h-7.5 px-2.5 text-xs rounded-lg bg-[var(--surface-default)] text-[var(--ink-primary)] border-0 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-[var(--ink-tertiary)] block mb-0.5">
                          Max ({field.unit || "value"})
                        </label>
                        <input
                          type="number"
                          placeholder={field.max !== undefined ? String(field.max) : "Max"}
                          step={field.step || 1}
                          value={(currentValue as NumberRangeValue)?.max ?? ""}
                          onChange={(e) => {
                            const curr = (currentValue || {}) as NumberRangeValue;
                            const maxVal = e.target.value ? Number(e.target.value) : undefined;
                            handleFieldChange(field.id, { ...curr, max: maxVal });
                          }}
                          className="w-full h-7.5 px-2.5 text-xs rounded-lg bg-[var(--surface-default)] text-[var(--ink-primary)] border-0 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* 5. Flat Boolean Switch */}
                  {field.type === "boolean" && (
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--canvas-inset)] w-fit">
                      <button
                        type="button"
                        onClick={() => handleFieldChange(field.id, true)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors select-none ${currentValue === true
                          ? "bg-[var(--brand-primary)] text-white"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                          }`}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFieldChange(field.id, false)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors select-none ${currentValue === false
                          ? "bg-[var(--brand-primary)] text-white"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                          }`}
                      >
                        No
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Flat Minimal Sticky Footer */}
        <div className="px-5 py-3.5 bg-[var(--canvas-default)] flex items-center justify-between gap-3">
          <div className="text-xs text-[var(--ink-tertiary)]">
            {filteredItemCount !== undefined && totalItemCount !== undefined ? (
              <span>
                <strong className="text-[var(--ink-primary)] font-semibold">{filteredItemCount}</strong> of {totalItemCount} records
              </span>
            ) : draftActiveCount > 0 ? (
              <span>{draftActiveCount} criteria selected</span>
            ) : (
              <span>All records</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-medium h-8 px-3 rounded-xl bg-[var(--canvas-inset)] hover:bg-[var(--surface-hover)] text-[var(--ink-secondary)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="text-xs font-semibold h-8 px-4 rounded-xl bg-[var(--brand-primary)] text-white hover:opacity-90 active:scale-98 transition-all"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
