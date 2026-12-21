"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pin,
  PinOff,
  MoreVertical,
  Loader2,
  CheckSquare,
  Square,
  MinusSquare,
  Settings,
  Rows2,
  Rows3,
  Rows4,
} from "lucide-react";
import { DataTableColumn, DataViewConfig } from "../types";

export interface TableViewProps<T extends Record<string, any>> {
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
  config: DataViewConfig;
  onConfigChange?: (newConfig: Partial<DataViewConfig>) => void;
}

interface RowActionsDropdownProps {
  cellContent: React.ReactNode;
}

function RowActionsDropdown({ cellContent }: RowActionsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown on click outside or window scroll/resize
  useEffect(() => {
    function handleClose() {
      setIsOpen(false);
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClose);
      window.addEventListener("scroll", handleClose, { passive: true });
      window.addEventListener("resize", handleClose);
    }
    return () => {
      document.removeEventListener("mousedown", handleClose);
      window.removeEventListener("scroll", handleClose);
      window.removeEventListener("resize", handleClose);
    };
  }, [isOpen]);

  const handleTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords({
      top: rect.bottom + 4, // 4px gap
      left: Math.max(8, rect.left), // Ensure it doesn't overflow left edge of screen
    });
    setIsOpen(!isOpen);
  };

  const renderMenuItems = (content: React.ReactNode) => {
    if (!React.isValidElement(content)) return null;

    const element = content as React.ReactElement<any>;
    const children = React.Children.toArray(element.props.children);

    return children.map((child, idx) => {
      if (!React.isValidElement(child)) return null;

      const childElement = child as React.ReactElement<any>;
      const { onClick, href, title, children: childChildren } = childElement.props;

      // Find if there is any text label
      const textNode = React.Children.toArray(childChildren).find(
        (c) => typeof c === "string"
      );
      const label = textNode ? String(textNode) : title || "";

      // Find icon (if any)
      const icon = React.Children.toArray(childChildren).find(
        (c) => React.isValidElement(c)
      );

      // Handler that closes dropdown and triggers original click
      const handleItemClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsOpen(false);
        if (onClick) onClick(e);
      };

      const itemInner = (
        <span className="flex items-center gap-2 w-full text-left truncate">
          {icon && (
            <span className="shrink-0 text-[var(--ink-tertiary)] group-hover/item:text-[var(--brand-primary)] transition-colors">
              {icon}
            </span>
          )}
          <span className="truncate font-medium">{label}</span>
        </span>
      );

      if (href) {
        return (
          <a
            key={idx}
            href={href}
            onClick={handleItemClick}
            className="flex items-center w-full px-2.5 py-1.5 text-xs text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] hover:text-[var(--brand-primary)] group/item rounded-lg transition-colors cursor-pointer"
            style={{ textDecoration: "none" }}
          >
            {itemInner}
          </a>
        );
      }

      return (
        <button
          key={idx}
          type="button"
          onClick={handleItemClick}
          className="flex items-center w-full px-2.5 py-1.5 text-xs text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] hover:text-[var(--brand-primary)] group/item rounded-lg transition-colors cursor-pointer bg-transparent border-none text-left"
        >
          {itemInner}
        </button>
      );
    });
  };

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={handleTriggerClick}
        className="p-1 rounded-md text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer flex items-center justify-center mx-auto"
        title="Actions"
      >
        <MoreVertical size={14} />
      </button>

      {isOpen && mounted && typeof document !== "undefined" && createPortal(
        <div
          className="fixed min-w-[140px] max-w-xs rounded-xl bg-[var(--surface-default)] border border-[var(--border-subtle)] shadow-lg p-1 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100"
          style={{
            top: coords.top,
            left: coords.left,
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {renderMenuItems(cellContent)}
        </div>,
        document.body
      )}
    </div>
  );
}

export function TableView<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onRowClick,
  emptyState,
  config,
  onConfigChange,
}: TableViewProps<T>) {
  // Column Widths state
  const [widths, setWidths] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    columns.forEach((col) => {
      const w = typeof col.width === "number" ? col.width : parseInt(String(col.width)) || 150;
      initial[col.id] = w;
    });
    return initial;
  });

  // Table Options Dropdown State (Density & Columns Visibility)
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const optionsRef = useRef<HTMLTableHeaderCellElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        isOptionsOpen &&
        optionsRef.current &&
        !optionsRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOptionsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOptionsOpen]);

  useEffect(() => {
    function handleClose() {
      setIsOptionsOpen(false);
    }
    if (isOptionsOpen) {
      window.addEventListener("scroll", handleClose, { passive: true });
      window.addEventListener("resize", handleClose);
    }
    return () => {
      window.removeEventListener("scroll", handleClose);
      window.removeEventListener("resize", handleClose);
    };
  }, [isOptionsOpen]);

  // Sync widths if columns change
  useEffect(() => {
    setWidths((prev) => {
      const next = { ...prev };
      let changed = false;
      columns.forEach((col) => {
        if (next[col.id] === undefined) {
          const w = typeof col.width === "number" ? col.width : parseInt(String(col.width)) || 150;
          next[col.id] = w;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [columns]);

  // Scroll Container Shadow state
  const containerRef = useRef<HTMLDivElement>(null);
  const [showShadow, setShowShadow] = useState(false);

  const checkScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const hasScrollableContentToRight = el.scrollWidth > el.clientWidth && el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setShowShadow(hasScrollableContentToRight);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    checkScroll();

    const resizeObserver = new ResizeObserver(() => {
      checkScroll();
    });
    resizeObserver.observe(el);

    el.addEventListener("scroll", checkScroll);
    return () => {
      resizeObserver.disconnect();
      el.removeEventListener("scroll", checkScroll);
    };
  }, [checkScroll]);

  // Sort State
  const sortBy = config.sortBy;
  const sortDirection = config.sortDirection || "asc";

  const handleSort = (columnId: string) => {
    if (sortBy === columnId) {
      if (sortDirection === "asc") {
        onConfigChange?.({ sortBy: columnId, sortDirection: "desc" });
      } else {
        onConfigChange?.({ sortBy: undefined, sortDirection: "asc" });
      }
    } else {
      onConfigChange?.({ sortBy: columnId, sortDirection: "asc" });
    }
  };

  const handleSettingsClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords({
      top: rect.bottom + 4,
      left: rect.right - 208,
    });
    setIsOptionsOpen(!isOptionsOpen);
  };

  // Density Classes
  const density = config.density || "compact";
  const rowHeightClass = useMemo(() => {
    switch (density) {
      case "compact":
        return "py-1.5 px-3 text-xs";
      case "comfortable":
        return "py-3 px-3.5 text-sm";
      default:
        return "py-2 px-3 text-xs";
    }
  }, [density]);

  // Filter columns by visibility
  const visibleColumns = useMemo(() => {
    if (!config.visibleColumns || config.visibleColumns.length === 0) {
      return columns.filter((c) => !c.defaultHidden && c.id !== "actions");
    }
    const visibleSet = new Set(config.visibleColumns);
    return columns.filter((c) => visibleSet.has(c.id) && c.id !== "actions");
  }, [columns, config.visibleColumns]);

  const actionsColumn = useMemo(() => {
    return columns.find((c) => c.id === "actions");
  }, [columns]);

  const totalWidth = useMemo(() => {
    let sum = 40; // Selection checkbox column width
    if (actionsColumn) {
      sum += 40; // Actions prefix column width
    }
    visibleColumns.forEach((col) => {
      sum += widths[col.id] || (typeof col.width === "number" ? col.width : parseInt(String(col.width)) || 150);
    });
    sum += 40; // Options suffix column width
    return sum;
  }, [visibleColumns, widths, actionsColumn]);

  const handleResizeStart = useCallback((e: React.MouseEvent, columnId: string) => {
    e.stopPropagation();
    e.preventDefault();

    const startX = e.clientX;
    const startWidth = widths[columnId] || 150;

    // Snapshot the total width of all OTHER columns + fixed cols at drag start.
    // The resized column must stay wide enough that totalWidth >= containerWidth.
    const containerWidth = containerRef.current?.clientWidth ?? 0;
    const otherColsWidth = Object.entries(widths)
      .filter(([id]) => id !== columnId)
      .reduce((sum, [, w]) => sum + w, 0);
    // Fixed columns: selection (40) + options (40) + actions (40 if present)
    const fixedWidth = otherColsWidth + 40 + 40; // will add actionsColumn below

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const col = columns.find((c) => c.id === columnId);
      const minW = Math.max(
        col?.minWidth || 50,
        // Don't let total drop below the container
        containerWidth - fixedWidth
      );
      const maxW = col?.maxWidth || 1000;
      const newWidth = Math.max(minW, Math.min(maxW, startWidth + deltaX));

      setWidths((prev) => ({
        ...prev,
        [columnId]: newWidth,
      }));
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  }, [widths, columns, containerRef]);

  // Sorted Data
  const sortedData = useMemo(() => {
    if (!sortBy) return data;
    const col = columns.find((c) => c.id === sortBy);
    if (!col) return data;

    return [...data].sort((a, b) => {
      let valA = col.accessorFn ? col.accessorFn(a) : col.accessorKey ? a[col.accessorKey as string] : "";
      let valB = col.accessorFn ? col.accessorFn(b) : col.accessorKey ? b[col.accessorKey as string] : "";

      if (valA === null || valA === undefined) valA = "";
      if (valB === null || valB === undefined) valB = "";

      if (typeof valA === "number" && typeof valB === "number") {
        return sortDirection === "asc" ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortDirection === "asc" ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  }, [data, sortBy, sortDirection, columns]);

  const allSelected = data.length > 0 && selectedIds.size === data.length;
  const isIndeterminate = selectedIds.size > 0 && selectedIds.size < data.length;

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center gap-3 text-[var(--ink-tertiary)] min-h-[300px]">
        <Loader2 className="animate-spin text-[var(--brand-primary)]" size={24} />
        <span className="text-xs font-medium">Loading records...</span>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="p-12">
        {emptyState || (
          <div className="text-center py-12 text-[var(--ink-tertiary)] text-xs">
            No records found.
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full overflow-x-auto select-text">
      <table
        className="text-left border-collapse"
        style={{
          tableLayout: "fixed",
          // Always at least as wide as the container so columns
          // keep their explicit sizes and don't stretch to fill gaps.
          width: Math.max(totalWidth, containerRef.current?.clientWidth ?? 0),
        }}
      >
        <colgroup>
          {actionsColumn && <col style={{ width: 40 }} />}
          <col style={{ width: 40 }} />
          {visibleColumns.map((col) => (
            <col key={col.id} style={{ width: widths[col.id] || 150 }} />
          ))}
          <col style={{ width: 40 }} />
        </colgroup>
        {/* Table Header */}
        <thead>
          <tr className="border-b border-[var(--border-subtle)] bg-[var(--canvas-inset)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            {/* Row Actions Header */}
            {actionsColumn && (
              <th className="w-10 px-3 py-2 text-center select-none" />
            )}

            {/* Selection Checkbox */}
            <th className="w-10 px-3 py-2 text-center select-none">
              <button
                type="button"
                onClick={onToggleSelectAll}
                className="text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)] transition-colors flex items-center justify-center mx-auto"
                title={allSelected ? "Deselect all" : "Select all"}
              >
                {allSelected ? (
                  <CheckSquare size={15} className="text-[var(--brand-primary)]" />
                ) : isIndeterminate ? (
                  <MinusSquare size={15} className="text-[var(--brand-primary)]" />
                ) : (
                  <Square size={15} />
                )}
              </button>
            </th>

            {/* Column Headers */}
            {visibleColumns.map((col) => {
              const isSorted = sortBy === col.id;

              return (
                <th
                  key={col.id}
                  style={{
                    textAlign: col.align || "left",
                    position: "relative",
                  }}
                  className={`px-3 py-2 select-none group/th transition-colors ${col.sortable !== false ? "cursor-pointer hover:bg-[var(--surface-hover)]" : ""
                    }`}
                  onClick={() => col.sortable !== false && handleSort(col.id)}
                >
                  <div
                    className={`flex items-center gap-1.5 ${col.align === "right"
                        ? "justify-end"
                        : col.align === "center"
                          ? "justify-center"
                          : "justify-start"
                      }`}
                  >
                    <span className="truncate">{col.header}</span>
                    {col.sortable !== false && (
                      <span className="text-[var(--ink-tertiary)] shrink-0">
                        {isSorted ? (
                          sortDirection === "asc" ? (
                            <ArrowUp size={12} className="text-[var(--brand-primary)] font-bold" />
                          ) : (
                            <ArrowDown size={12} className="text-[var(--brand-primary)] font-bold" />
                          )
                        ) : (
                          <ArrowUpDown
                            size={11}
                            className="opacity-0 group-hover/th:opacity-60 transition-opacity"
                          />
                        )}
                      </span>
                    )}
                  </div>
                  {/* Resize Handle */}
                  <div
                    onMouseDown={(e) => handleResizeStart(e, col.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-[var(--brand-primary)]/40 active:bg-[var(--brand-primary)] z-10 select-none"
                  />
                </th>
              );
            })}
            {/* Options Dropdown Column */}
            <th
              ref={optionsRef}
              className="w-10 px-2 py-2 text-center select-none bg-[var(--canvas-inset)] sticky right-0 z-20 border-l border-b border-[var(--border-subtle)]"
            >
              <button
                type="button"
                onClick={handleSettingsClick}
                className="h-6 w-6 rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] flex items-center justify-center transition-colors mx-auto"
                title="Table options"
              >
                <Settings size={13} />
              </button>

              {isOptionsOpen && typeof window !== "undefined" && createPortal(
                <div
                  ref={dropdownRef}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    position: "fixed",
                    top: coords.top,
                    left: coords.left,
                    zIndex: 9999,
                  }}
                  className="w-60 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-2.5 shadow-xl text-left normal-case tracking-normal font-normal text-xs animate-in fade-in zoom-in-95"
                >
                  {/* Density Controls */}
                  <div className="px-2 py-1 font-semibold text-[var(--ink-primary)] border-b border-[var(--border-subtle)] mb-2 flex items-center justify-between">
                    <span>Density</span>
                    <span className="text-[10px] font-normal text-[var(--ink-tertiary)] capitalize">{config.density || "compact"}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 px-1 mb-3">
                    {([
                      { d: "compact", Icon: Rows4, label: "Compact" },
                      { d: "normal", Icon: Rows3, label: "Normal" },
                      { d: "comfortable", Icon: Rows2, label: "Comfortable" },
                    ] as const).map(({ d, Icon, label }) => (
                      <button
                        key={d}
                        type="button"
                        title={label}
                        onClick={() => onConfigChange?.({ density: d })}
                        className={`h-9 flex items-center justify-center rounded-lg border transition-all ${(config.density || "compact") === d
                            ? "bg-[var(--brand-primary)]/10 text-[var(--brand-primary)] border-[var(--brand-primary)]/40 shadow-sm"
                            : "border-[var(--border-subtle)] text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] hover:border-[var(--border-tertiary)]"
                          }`}
                      >
                        <Icon size={15} />
                      </button>
                    ))}
                  </div>

                  {/* Columns Visibility Controls */}
                  <div className="px-2 py-1 font-semibold text-[var(--ink-primary)] border-b border-[var(--border-subtle)] mb-1">
                    Columns & Fields
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-0.5 px-1">
                    {columns.map((col) => {
                      const isVisible =
                        !config.visibleColumns || config.visibleColumns.includes(col.id);
                      return (
                        <label
                          key={col.id}
                          className="flex items-center justify-between px-2 py-1 rounded hover:bg-[var(--surface-hover)] cursor-pointer select-none text-[var(--ink-primary)] font-normal text-[11px]"
                        >
                          <span className="truncate">{col.header}</span>
                          <input
                            type="checkbox"
                            checked={isVisible}
                            onChange={() => {
                              const current = config.visibleColumns || columns.map((c) => c.id);
                              const next = current.includes(col.id)
                                ? current.filter((id) => id !== col.id)
                                : [...current, col.id];
                              onConfigChange?.({ visibleColumns: next });
                            }}
                            className="rounded text-[var(--brand-primary)] focus:ring-0 cursor-pointer"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>,
                document.body
              )}
            </th>
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--ink-primary)]">
          {sortedData.map((row, index) => {
            const rowId = row.id || `row_${index}`;
            const isSelected = selectedIds.has(rowId);

            return (
              <tr
                key={rowId}
                onClick={() => onRowClick?.(row)}
                className={`group transition-colors ${isSelected
                    ? "bg-[var(--brand-subtle)]/40 hover:bg-[var(--brand-subtle)]/60"
                    : "hover:bg-[var(--surface-hover)]"
                  } ${onRowClick ? "cursor-pointer" : ""}`}
              >
                {/* Actions Menu Cell */}
                {actionsColumn && (
                  <td
                    className="px-3 py-1.5 text-center select-none"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <RowActionsDropdown
                      cellContent={actionsColumn.cell ? actionsColumn.cell(row) : null}
                    />
                  </td>
                )}

                {/* Row Checkbox */}
                <td
                  className="px-3 py-1.5 text-center select-none"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSelect(rowId);
                  }}
                >
                  <button
                    type="button"
                    className="text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)] transition-colors flex items-center justify-center mx-auto"
                  >
                    {isSelected ? (
                      <CheckSquare size={14} className="text-[var(--brand-primary)]" />
                    ) : (
                      <Square size={14} className="opacity-40 group-hover:opacity-100 transition-opacity" />
                    )}
                  </button>
                </td>

                {/* Cells */}
                {visibleColumns.map((col) => {
                  let cellContent: React.ReactNode;
                  if (col.cell) {
                    cellContent = col.cell(row, index);
                  } else if (col.accessorFn) {
                    cellContent = col.accessorFn(row);
                  } else if (col.accessorKey) {
                    cellContent = row[col.accessorKey as string];
                  }

                  return (
                    <td
                      key={col.id}
                      style={{
                        textAlign: col.align || "left",
                      }}
                      className={rowHeightClass}
                    >
                      {cellContent !== null && cellContent !== undefined ? cellContent : "—"}
                    </td>
                  );
                })}
                {/* Options Column spacing cell */}
                <td
                  className={`w-10 px-2 py-1.5 text-center select-none sticky right-0 z-10 border-l border-[var(--border-subtle)] transition-colors ${isSelected
                      ? "bg-[var(--canvas-subtle)]"
                      : "bg-[var(--surface-default)] group-hover:bg-[var(--surface-hover)]"
                    }`}
                />
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
