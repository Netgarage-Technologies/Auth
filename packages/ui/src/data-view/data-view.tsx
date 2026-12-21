"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Table,
  Kanban,
  BarChart3,
  Calendar,
  Grid,
  LayoutGrid,
  Plus,
  MoreVertical,
  Edit2,
  Copy,
  Trash2,
  Star,
  Download,
  Maximize2,
  Minimize2,
  Check,
  ChevronDown,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { api, DataViewRecord } from "@netgarage/api-client";
import { Button } from "../button";
import { DataViewProps, DataViewConfig, DataViewType } from "./types";
import { DataViewFactory } from "./view-factory";

const VIEW_ICONS: Record<DataViewType, React.ComponentType<{ size?: number; className?: string }>> = {
  table: Table,
  kanban: Kanban,
  chart: BarChart3,
  timeline: Calendar,
  grid: Grid,
  tile: LayoutGrid,
};

const VIEW_LABELS: Record<DataViewType, string> = {
  table: "Table",
  kanban: "Kanban",
  chart: "Chart",
  timeline: "Timeline",
  grid: "Card Grid",
  tile: "Tiles",
};

export function DataView<T extends Record<string, any> = any>({
  columns,
  data,
  loading = false,
  storageKey,
  tenantId,
  teamspaceId,
  kpiGrid,
  onConfigureKpis,
  kpiCustomizeAction,
  filterValues,
  onFilterChange,
  search,
  onSearchChange,
  onActiveViewChange,
  defaultViewType = "table",
  availableViews,
  initialViews,
  allowCustomViews = true,
  onRowClick,
  onItemClick,
  onItemMove,
  onCellEdit,
  bulkActions = [],
  filters,
  toolbarActions,
  searchPlaceholder,
  emptyState,
  actions,
  groupByOptions,
  dateFieldOptions,
  numericFieldOptions,
  titleField,
  subtitleField,
  className = "",
}: DataViewProps<T>) {
  // Builtin default views (with any cached configs)
  const defaultPresets = useMemo(() => {
    const rawPresets =
      initialViews && initialViews.length > 0
        ? initialViews
        : DataViewFactory.createDefaultViews(columns, storageKey, defaultViewType);

    return rawPresets.map((preset) => {
      if (typeof window !== "undefined") {
        try {
          const cached = localStorage.getItem(`${storageKey}_view_config_${preset.id}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            return {
              ...preset,
              ...parsed,
              filterValues: parsed.filterValues || {},
              search: parsed.search || "",
            };
          }
        } catch {}
      }
      return {
        ...preset,
        filterValues: preset.filterValues || {},
        search: preset.search || "",
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, defaultViewType]);

  const [views, setViews] = useState<DataViewConfig[]>(defaultPresets);
  const [activeViewId, setActiveViewId] = useState<string>(
    defaultPresets.find((v) => v.isDefault)?.id || defaultPresets[0]?.id || "default_all"
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeTabMenuId, setActiveTabMenuId] = useState<string | null>(null);
  const [tabMenuPosition, setTabMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isViewDropdownOpen, setIsViewDropdownOpen] = useState(false);

  // Quick Rename Modal
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [renameTargetView, setRenameTargetView] = useState<DataViewConfig | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const prevActiveViewIdRef = useRef<string | null>(null);
  const persistTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Close view selector dropdown & tab menus on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const container = document.getElementById("data-view-selector-container");
      if (container && !container.contains(event.target as Node)) {
        setIsViewDropdownOpen(false);
      }
      const floatingMenu = document.getElementById("data-view-tab-floating-menu");
      if (floatingMenu && !floatingMenu.contains(event.target as Node)) {
        setActiveTabMenuId(null);
        setTabMenuPosition(null);
      }
    }
    if (isViewDropdownOpen || activeTabMenuId !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isViewDropdownOpen, activeTabMenuId]);

  // Load Custom Views from Backend DB / Local Storage
  const loadViewsFromBackend = useCallback(async () => {
    try {
      const res = await api.listDataViews(storageKey, teamspaceId, tenantId);
      if (res && res.items && res.items.length > 0) {
        const customViews: DataViewConfig[] = res.items.map((record: DataViewRecord) => ({
          id: record.id,
          name: record.name,
          viewType: (record.view_type || "table") as DataViewType,
          isDefault: record.is_default,
          isShared: record.is_shared,
          groupByField: record.config?.groupByField,
          dateField: record.config?.dateField,
          visibleColumns: record.config?.visibleColumns,
          density: record.config?.density,
          chartConfig: record.config?.chartConfig,
          cardFields: record.config?.cardFields,
          filterValues: record.config?.filterValues || {},
          search: record.config?.search || "",
        }));

        const combined = [...defaultPresets, ...customViews];
        setViews(combined);

        const savedDefault = storageKey === "inventory_purchase_orders"
          ? customViews.find((view) => view.isDefault)
          : undefined;
        const defaultView = savedDefault ?? combined.find((view) => view.isDefault) ?? combined[0];
        if (defaultView) {
          setActiveViewId(defaultView.id);
          onFilterChange?.(defaultView.filterValues || {});
          onSearchChange?.(defaultView.search || "");
          onActiveViewChange?.(defaultView);
        }
      }
    } catch (err) {
      console.warn("Failed to load custom views from backend", err);
    }
  }, [storageKey, teamspaceId, tenantId, defaultPresets, onFilterChange, onSearchChange, onActiveViewChange]);

  useEffect(() => {
    loadViewsFromBackend();
  }, [loadViewsFromBackend]);

  // Active View Configuration
  const activeView = useMemo(() => {
    return views.find((v) => v.id === activeViewId) || views[0] || defaultPresets[0];
  }, [views, activeViewId, defaultPresets]);

  // Synchronize active view filters and search when activeViewId changes
  useEffect(() => {
    if (prevActiveViewIdRef.current !== activeViewId) {
      prevActiveViewIdRef.current = activeViewId;
      const current = views.find((v) => v.id === activeViewId);
      if (current) {
        onFilterChange?.(current.filterValues || {});
        onSearchChange?.(current.search || "");
        onActiveViewChange?.(current);
      }
    }
  }, [activeViewId, views, onFilterChange, onSearchChange, onActiveViewChange]);

  // Keep activeView filters/search updated and persist changes per view
  useEffect(() => {
    if (filterValues === undefined && search === undefined) return;

    setViews((prev) => {
      const idx = prev.findIndex((v) => v.id === activeViewId);
      if (idx === -1) return prev;

      const current = prev[idx];
      const isFiltersSame =
        filterValues === undefined ||
        JSON.stringify(current.filterValues || {}) === JSON.stringify(filterValues || {});
      const isSearchSame = search === undefined || (current.search || "") === (search || "");

      if (isFiltersSame && isSearchSame) return prev;

      const updatedView: DataViewConfig = {
        ...current,
        filterValues: filterValues !== undefined ? filterValues : current.filterValues,
        search: search !== undefined ? search : current.search,
      };

      const nextViews = [...prev];
      nextViews[idx] = updatedView;

      // Debounced persist to backend DB / LocalStorage
      if (persistTimeoutRef.current) clearTimeout(persistTimeoutRef.current);
      persistTimeoutRef.current = setTimeout(() => {
        if (updatedView.id.startsWith("default_")) {
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                `${storageKey}_view_config_${updatedView.id}`,
                JSON.stringify({
                  filterValues: updatedView.filterValues,
                  search: updatedView.search,
                  density: updatedView.density,
                  viewType: updatedView.viewType,
                })
              );
            } catch {}
          }
        } else {
          api
            .updateDataView(
              updatedView.id,
              {
                config: {
                  groupByField: updatedView.groupByField,
                  dateField: updatedView.dateField,
                  visibleColumns: updatedView.visibleColumns,
                  density: updatedView.density,
                  chartConfig: updatedView.chartConfig,
                  cardFields: updatedView.cardFields,
                  filterValues: updatedView.filterValues,
                  search: updatedView.search,
                },
              },
              tenantId,
              storageKey
            )
            .catch((err) => console.warn("Failed to persist view config", err));
        }
      }, 350);

      return nextViews;
    });
  }, [filterValues, search, activeViewId, storageKey, tenantId]);

  // Tab Selection Handler
  const handleSelectView = (targetViewId: string) => {
    setActiveViewId(targetViewId);
    setSelectedIds(new Set());
    const target = views.find((v) => v.id === targetViewId);
    if (target) {
      onFilterChange?.(target.filterValues || {});
      onSearchChange?.(target.search || "");
      onActiveViewChange?.(target);
    }
  };

  // View Selection Handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.size === data.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.map((item, idx) => item.id || `row_${idx}`)));
    }
  };

  // View Config Mutation Handlers
  const handleUpdateActiveConfig = (newConfig: Partial<DataViewConfig>) => {
    setViews((prev) =>
      prev.map((v) => (v.id === activeView.id ? { ...v, ...newConfig } : v))
    );
  };

  const handleDeleteView = async (viewId: string) => {
    if (viewId.startsWith("default_")) {
      alert("Builtin preset views cannot be deleted.");
      return;
    }
    if (!confirm("Are you sure you want to delete this view?")) return;

    setViews((prev) => prev.filter((v) => v.id !== viewId));
    if (activeViewId === viewId) {
      const fallback = views.find((v) => v.id !== viewId) || defaultPresets[0];
      if (fallback) {
        handleSelectView(fallback.id);
      }
    }

    try {
      await api.deleteDataView(viewId, storageKey, tenantId);
    } catch (err) {
      console.error("Failed to delete view from DB", err);
    }
  };

  const handleSetDefault = async (viewId: string) => {
    setViews((prev) =>
      prev.map((v) => ({
        ...v,
        isDefault: v.id === viewId,
      }))
    );
    if (!viewId.startsWith("default_")) {
      try {
        await api.updateDataView(viewId, { is_default: true }, tenantId, storageKey);
      } catch (err) {
        console.error("Failed to set default view", err);
      }
    }
  };

  const handleDuplicateView = async (view: DataViewConfig) => {
    const duplicated: DataViewConfig = {
      ...view,
      id: "view_" + Date.now(),
      name: `${view.name} (Copy)`,
      isDefault: false,
      filterValues: view.filterValues ? JSON.parse(JSON.stringify(view.filterValues)) : {},
      search: view.search || "",
    };
    try {
      const created = await api.createDataView(
        {
          storage_key: storageKey,
          name: duplicated.name,
          view_type: duplicated.viewType,
          teamspace_id: teamspaceId || null,
          config: {
            groupByField: duplicated.groupByField,
            dateField: duplicated.dateField,
            visibleColumns: duplicated.visibleColumns,
            chartConfig: duplicated.chartConfig,
            cardFields: duplicated.cardFields,
            density: duplicated.density,
            filterValues: duplicated.filterValues,
            search: duplicated.search,
          },
          is_default: false,
          is_shared: duplicated.isShared,
        },
        tenantId
      );
      const newConfig: DataViewConfig = {
        ...duplicated,
        id: created.id,
        isShared: created.is_shared,
      };
      setViews((prev) => [...prev, newConfig]);
      handleSelectView(newConfig.id);
    } catch (err) {
      console.error("Failed to duplicate view in DB", err);
      setViews((prev) => [...prev, duplicated]);
      handleSelectView(duplicated.id);
    }
  };

  const handleCreateAutoNewView = async () => {
    // Find next "New View N"
    const existingNumbers = views
      .map((v) => {
        const match = v.name.match(/^New View\s*(\d+)$/i);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => n > 0);

    const nextNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : (views.length || 1);
    const name = `New View ${nextNum}`;

    const newView: DataViewConfig = {
      id: "view_" + Date.now(),
      name,
      viewType: defaultViewType || "table",
      visibleColumns: columns.filter((c) => !c.defaultHidden).map((c) => c.id),
      density: activeView?.density || "compact",
      groupByField: activeView?.groupByField || "status",
      cardFields: activeView?.cardFields || columns.filter((c) => !c.defaultHidden).map((c) => c.id).slice(0, 4),
      dateField: activeView?.dateField || "created_at",
      filterValues: {},
      search: "",
      isDefault: false,
      isShared: true,
    };

    try {
      const created = await api.createDataView(
        {
          storage_key: storageKey,
          name: newView.name,
          view_type: newView.viewType,
          teamspace_id: teamspaceId || null,
          config: {
            visibleColumns: newView.visibleColumns,
            density: newView.density,
            groupByField: newView.groupByField,
            cardFields: newView.cardFields,
            dateField: newView.dateField,
            filterValues: newView.filterValues,
            search: newView.search,
          },
          is_default: false,
          is_shared: true,
        },
        tenantId
      );

      const savedView: DataViewConfig = {
        ...newView,
        id: created.id,
        isShared: created.is_shared,
      };
      setViews((prev) => [...prev, savedView]);
      handleSelectView(savedView.id);
    } catch (err) {
      setViews((prev) => [...prev, newView]);
      handleSelectView(newView.id);
    }
  };

  const handleRenameView = async (newName: string) => {
    if (!renameTargetView || !newName.trim()) return;
    const targetId = renameTargetView.id;
    const updatedName = newName.trim();

    setViews((prev) =>
      prev.map((v) => (v.id === targetId ? { ...v, name: updatedName } : v))
    );

    if (!targetId.startsWith("default_")) {
      try {
        await api.updateDataView(targetId, { name: updatedName }, tenantId, storageKey);
      } catch (err) {
        console.error("Failed to rename view in DB", err);
      }
    }
    setIsRenameModalOpen(false);
    setRenameTargetView(null);
    setRenameValue("");
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (data.length === 0) return;
    const exportColumns = columns.filter((c) => !c.defaultHidden);
    const headers = exportColumns.map((c) => `"${c.header}"`).join(",");
    const rows = data.map((row) =>
      exportColumns
        .map((col) => {
          let val = col.accessorFn ? col.accessorFn(row) : col.accessorKey ? row[col.accessorKey as string] : "";
          if (val === null || val === undefined) val = "";
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(",")
    );

    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${storageKey}_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Selected rows items
  const selectedRows = useMemo(() => {
    return data.filter((item, idx) => selectedIds.has(item.id || `row_${idx}`));
  }, [data, selectedIds]);

  // Lookup renderer from Factory
  const viewDef = DataViewFactory.get(activeView.viewType) || DataViewFactory.get("table")!;
  const ViewComponent = viewDef.renderer;

  return (
    <div
      className={`flex flex-col space-y-3 transition-all ${isFullscreen
        ? "fixed inset-0 z-50 p-6 bg-[var(--canvas-default)] overflow-y-auto"
        : className
        }`}
    >
      {/* 1. Tabbar with darker separator background, pill tabs, +, X, and customize KPI button */}
      <div className="flex items-center justify-between gap-2.5 bg-[var(--canvas-inset)] rounded-full select-none">
        {/* Left side: View Tabs */}
        <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar" id="data-view-tab-menu-container">
          {views.map((v) => {
            const isActive = v.id === activeView.id;
            const Icon = VIEW_ICONS[v.viewType] || Table;
            const label = v.name || VIEW_LABELS[v.viewType] || "View";
            const canClose = views.length > 1 && !v.isDefault;

            return (
              <div key={v.id} className="relative shrink-0 flex items-center">
                <div
                  onDoubleClick={() => {
                    setRenameTargetView(v);
                    setRenameValue(v.name);
                    setIsRenameModalOpen(true);
                  }}
                  className={`group/tab inline-flex items-center gap-1.5 text-xs h-7.5 px-3 rounded-full font-medium transition-all cursor-pointer select-none ${
                    isActive
                      ? "bg-[var(--surface-default)] text-[var(--ink-primary)] font-semibold shadow-xs border border-[var(--border-subtle)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] border border-transparent"
                  }`}
                  onClick={() => handleSelectView(v.id)}
                  title="Click to select, double-click to rename"
                >
                  <Icon
                    size={12}
                    className={isActive ? "text-[var(--brand-primary)]" : "text-[var(--ink-tertiary)]"}
                  />
                  <span className="truncate max-w-[140px]">{label}</span>
                  {v.isDefault && (
                    <span className="text-[9px] font-semibold text-[var(--ink-tertiary)] bg-[var(--canvas-subtle)] px-1.5 py-0.2 rounded-full border border-[var(--border-subtle)]">
                      Default
                    </span>
                  )}

                  {/* 3 dots menu button */}
                  {allowCustomViews && (
                    <button
                      id={`tab-menu-btn-${v.id}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (activeTabMenuId === v.id) {
                          setActiveTabMenuId(null);
                          setTabMenuPosition(null);
                        } else {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setTabMenuPosition({
                            top: rect.bottom + 6,
                            left: Math.max(8, rect.left - 20),
                          });
                          setActiveTabMenuId(v.id);
                        }
                      }}
                      className={`p-0.5 rounded-full text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-active)] transition-all cursor-pointer ${
                        isActive || activeTabMenuId === v.id
                          ? "opacity-80 hover:opacity-100"
                          : "opacity-0 group-hover/tab:opacity-80 hover:!opacity-100"
                      }`}
                      title="View options"
                    >
                      <MoreVertical size={11} />
                    </button>
                  )}

                  {/* X button for closing/deleting tab */}
                  {canClose && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteView(v.id);
                      }}
                      className="p-0.5 rounded-full text-[var(--ink-tertiary)] hover:text-red-500 hover:bg-red-500/15 transition-all ml-0.5 cursor-pointer opacity-70 group-hover/tab:opacity-100"
                      title={`Delete ${label}`}
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add View Tab Button */}
          {allowCustomViews && (
            <button
              type="button"
              onClick={handleCreateAutoNewView}
              className="inline-flex items-center justify-center text-xs h-7.5 w-7.5 rounded-full border border-dashed border-[var(--border-subtle)] text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)] hover:border-[var(--brand-primary)] hover:bg-[var(--surface-hover)] font-medium transition-all cursor-pointer shrink-0"
              title="Add new view"
            >
              <Plus size={13} />
            </button>
          )}
        </div>

        {/* Right side: KPI Customizer Action button */}
        {(onConfigureKpis || kpiCustomizeAction) && (
          <div className="shrink-0 flex items-center pl-2">
            {kpiCustomizeAction ? (
              kpiCustomizeAction
            ) : (
              <button
                type="button"
                onClick={onConfigureKpis}
                className="inline-flex items-center gap-1.5 text-xs h-7 px-3 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-default)] hover:bg-[var(--surface-hover)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] font-medium shadow-2xs transition-all cursor-pointer shrink-0 select-none"
                title="Configure KPI cards"
              >
                <SlidersHorizontal size={11} className="text-[var(--brand-primary)]" />
                <span>Customize KPIs</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Floating 3-Dot Tab Context Menu (rendered outside overflow containers) */}
      {activeTabMenuId && tabMenuPosition && (() => {
        const targetView = views.find((v) => v.id === activeTabMenuId);
        if (!targetView) return null;

        return (
          <div
            id="data-view-tab-floating-menu"
            style={{
              position: "fixed",
              top: `${tabMenuPosition.top}px`,
              left: `${tabMenuPosition.left}px`,
              zIndex: 9999,
            }}
            className="w-44 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-1 shadow-2xl text-xs text-[var(--ink-primary)] animate-in fade-in zoom-in-95 duration-100 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setRenameTargetView(targetView);
                setRenameValue(targetView.name);
                setIsRenameModalOpen(true);
                setActiveTabMenuId(null);
                setTabMenuPosition(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-[var(--surface-hover)] text-left cursor-pointer transition-colors"
            >
              <Edit2 size={13} className="text-[var(--ink-tertiary)]" />
              <span>Rename View</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleDuplicateView(targetView);
                setActiveTabMenuId(null);
                setTabMenuPosition(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-[var(--surface-hover)] text-left cursor-pointer transition-colors"
            >
              <Copy size={13} className="text-[var(--ink-tertiary)]" />
              <span>Duplicate</span>
            </button>
            {!targetView.isDefault && (
              <button
                type="button"
                onClick={() => {
                  handleSetDefault(targetView.id);
                  setActiveTabMenuId(null);
                  setTabMenuPosition(null);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-[var(--surface-hover)] text-left cursor-pointer transition-colors"
              >
                <Star size={13} className="text-amber-500" />
                <span>Set as Default</span>
              </button>
            )}
            {!targetView.isDefault && views.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  handleDeleteView(targetView.id);
                  setActiveTabMenuId(null);
                  setTabMenuPosition(null);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-red-500/10 text-red-600 text-left border-t border-[var(--border-subtle)] mt-1 pt-1 cursor-pointer transition-colors"
              >
                <Trash2 size={13} />
                <span>Delete View</span>
              </button>
            )}
          </div>
        );
      })()}

      {/* 2. KPI Grid if enabled */}
      {kpiGrid && (
        <div className="w-full">
          {kpiGrid}
        </div>
      )}

      {/* 3. Toolbar (Untouched: Filters on left, View selector & tools on right) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Filters / Search Bar (or custom filter toolbar) */}
        <div className="flex-1 min-w-[280px]">
          {filters}
        </div>

        {/* Controls: Distinct Separate Button Groups */}
        <div className="flex items-center gap-2 shrink-0 select-none">
          {/* Group 1: Dropdown View Type Selector */}
          <div className="relative" id="data-view-selector-container">
            <button
              type="button"
              onClick={() => setIsViewDropdownOpen(!isViewDropdownOpen)}
              className="inline-flex items-center gap-2 text-xs h-8 px-3 rounded-full border border-[var(--border-subtle)] shadow-2xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-overlay)] transition-all cursor-pointer shrink-0"
              title="Change view display type"
            >
              {React.createElement(VIEW_ICONS[activeView.viewType] || Table, {
                size: 13,
                className: "text-[var(--ink-tertiary)]",
              })}
              <span>{VIEW_LABELS[activeView.viewType] || "Table"}</span>
              <ChevronDown size={12} className="text-[var(--ink-tertiary)]" />
            </button>

            {isViewDropdownOpen && (
              <div
                className="absolute left-0 mt-1.5 w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-1 shadow-lg z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-2 py-1 font-bold text-[9px] text-[var(--ink-tertiary)] uppercase tracking-wider border-b border-[var(--border-subtle)] mb-1">
                  Display As
                </div>

                {(
                  [
                    { type: "table", label: "Table", icon: Table },
                    { type: "kanban", label: "Kanban Board", icon: Kanban },
                    { type: "chart", label: "Analytics Chart", icon: BarChart3 },
                    { type: "timeline", label: "Timeline", icon: Calendar },
                    { type: "grid", label: "Card Grid", icon: Grid },
                    { type: "tile", label: "Square Tiles", icon: LayoutGrid },
                  ] as const
                )
                  .filter((item) => !availableViews || availableViews.includes(item.type))
                  .map((item) => {
                    const isSelected = activeView.viewType === item.type;
                    const Icon = item.icon;

                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={async () => {
                          setIsViewDropdownOpen(false);
                          const updatedView: DataViewConfig = {
                            ...activeView,
                            viewType: item.type,
                          };
                          setViews((prev) =>
                            prev.map((v) => (v.id === activeView.id ? updatedView : v))
                          );
                          if (!activeView.id.startsWith("default_")) {
                            try {
                              await api.updateDataView(
                                activeView.id,
                                {
                                  view_type: item.type,
                                  config: {
                                    groupByField: updatedView.groupByField,
                                    dateField: updatedView.dateField,
                                    visibleColumns: updatedView.visibleColumns,
                                    density: updatedView.density,
                                    chartConfig: updatedView.chartConfig,
                                    cardFields: updatedView.cardFields,
                                    filterValues: updatedView.filterValues,
                                    search: updatedView.search,
                                  },
                                },
                                tenantId,
                                storageKey
                              );
                            } catch (err) {
                              console.error("Failed to update view type", err);
                            }
                          } else {
                            if (typeof window !== "undefined") {
                              try {
                                localStorage.setItem(
                                  `${storageKey}_view_config_${activeView.id}`,
                                  JSON.stringify({
                                    filterValues: updatedView.filterValues,
                                    search: updatedView.search,
                                    density: updatedView.density,
                                    viewType: updatedView.viewType,
                                  })
                                );
                              } catch {}
                            }
                          }
                        }}
                        className={`flex items-center justify-between w-full px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer select-none ${isSelected
                          ? "bg-[var(--surface-hover)] text-[var(--brand-primary)] font-semibold"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                          }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Icon
                            size={13}
                            className={isSelected ? "text-[var(--brand-primary)]" : "text-[var(--ink-tertiary)]"}
                          />
                          <span>{item.label}</span>
                        </span>
                        {isSelected && <Check size={12} className="text-[var(--brand-primary)] shrink-0" />}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Additional Actions */}
          {toolbarActions}

          {/* Group 2: Table & Display Tools Button Group */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas-inset)] shadow-2xs">

            {/* Export CSV */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="h-7 w-7 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] flex items-center justify-center transition-colors"
              title="Export CSV"
            >
              <Download size={13} />
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="h-7 w-7 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] flex items-center justify-center transition-colors"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (when rows are selected) */}
      {selectedIds.size > 0 && bulkActions.length > 0 && (
        <div className="px-3.5 py-2 bg-[var(--brand-subtle)]/70 border border-[var(--brand-primary)]/20 rounded-xl flex items-center justify-between gap-3 text-xs animate-in slide-in-from-top-1">
          <div className="flex items-center gap-2 font-medium text-[var(--brand-primary)]">
            <span className="font-bold">{selectedIds.size}</span>
            <span>records selected</span>
          </div>

          <div className="flex items-center gap-2">
            {bulkActions.map((action) => (
              <Button
                key={action.id}
                size="sm"
                variant={action.variant === "default" ? "primary" : action.variant || "outline"}
                disabled={action.disabled?.(selectedRows)}
                onClick={() => action.onClick(selectedRows)}
                className="text-xs h-7 px-2.5"
              >
                {action.icon}
                <span className="ml-1">{action.label}</span>
              </Button>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs h-7 px-2.5"
            >
              Deselect All
            </Button>
          </div>
        </div>
      )}

      {/* 4. The actual view showing the data */}
      <div className="border border-[var(--border-subtle)] rounded-2xl overflow-hidden shadow-[var(--shadow-xs)] bg-[var(--canvas-default)]">
        <ViewComponent
          columns={columns}
          data={data}
          loading={loading}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onRowClick={onRowClick || onItemClick}
          onItemMove={onItemMove}
          config={activeView}
          onConfigChange={handleUpdateActiveConfig}
          groupByOptions={groupByOptions}
          dateFieldOptions={dateFieldOptions}
          numericFieldOptions={numericFieldOptions}
          titleField={titleField}
          subtitleField={subtitleField}
          emptyState={emptyState}
        />
      </div>

      {/* Quick Rename View Modal */}
      {isRenameModalOpen && renameTargetView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[var(--surface-default)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl max-w-sm w-full p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Rename View</h3>
              <p className="text-xs text-[var(--ink-tertiary)] mt-0.5">
                Update the display name for this view tab.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (renameValue.trim()) {
                  handleRenameView(renameValue.trim());
                }
              }}
              className="space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <label className="font-semibold text-[var(--ink-primary)]">View Name *</label>
                <input
                  type="text"
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  placeholder="View name"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--canvas-default)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)] shadow-2xs text-xs"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setIsRenameModalOpen(false);
                    setRenameTargetView(null);
                    setRenameValue("");
                  }}
                  className="text-xs h-7 px-3"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  disabled={!renameValue.trim()}
                  className="text-xs h-7 px-3"
                >
                  Save
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Alias for 100% backward compatibility
export const DataTable = DataView;
