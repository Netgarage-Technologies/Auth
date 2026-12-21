"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check, Search, X } from "lucide-react";
import { cn } from "./utils";

export interface SelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
  disabled?: boolean;
}

export interface SelectProps {
  value?: string;
  onChange?: (value: string) => void;
  options: (SelectOption | string)[];
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  disabled?: boolean;
  searchable?: boolean;
  size?: "xs" | "sm" | "default";
  align?: "left" | "right";
}

export function Select({
  value,
  onChange,
  options,
  placeholder = "Select...",
  className,
  triggerClassName,
  menuClassName,
  disabled = false,
  searchable = false,
  size = "sm",
  align = "left",
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Normalize options to SelectOption objects
  const normalizedOptions: SelectOption[] = useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === "string") {
        return { value: opt, label: opt };
      }
      return opt;
    });
  }, [options]);

  const selectedOption = useMemo(() => {
    return normalizedOptions.find((opt) => opt.value === value);
  }, [normalizedOptions, value]);

  // Filter options if searchable
  const filteredOptions = useMemo(() => {
    if (!searchQuery) return normalizedOptions;
    const q = searchQuery.toLowerCase();
    return normalizedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    );
  }, [normalizedOptions, searchQuery]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus search on open
  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery("");
    }
  }, [isOpen, searchable]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "Escape") {
      setIsOpen(false);
    } else if (e.key === "Enter" || e.key === " ") {
      if (!isOpen) {
        e.preventDefault();
        setIsOpen(true);
      }
    }
  };

  const handleSelect = (optValue: string) => {
    onChange?.(optValue);
    setIsOpen(false);
  };

  const sizeClasses = {
    xs: "h-7 px-2 text-[11px]",
    sm: "h-8 px-2.5 text-xs",
    default: "h-9 px-3 text-sm",
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-block text-left select-none", className)}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={cn(
          "w-full rounded-lg bg-[var(--canvas-default)] border border-[var(--border-subtle)] text-[var(--ink-primary)] shadow-2xs cursor-pointer flex items-center justify-between gap-2 font-medium transition-all",
          "hover:bg-[var(--surface-hover)] focus:outline-none focus:ring-1 focus:ring-indigo-500",
          isOpen && "ring-1 ring-indigo-500 border-indigo-500 bg-[var(--surface-hover)]",
          disabled && "opacity-50 cursor-not-allowed",
          sizeClasses[size],
          triggerClassName
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-1.5 truncate">
          {selectedOption?.icon && (
            <span className="shrink-0 text-[var(--ink-secondary)]">
              {selectedOption.icon}
            </span>
          )}
          <span
            className={cn(
              "truncate",
              !selectedOption && "text-[var(--ink-tertiary)] font-normal"
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          size={12}
          className={cn(
            "shrink-0 text-[var(--ink-tertiary)] transition-transform duration-150",
            isOpen && "rotate-180 text-[var(--ink-primary)]"
          )}
        />
      </button>

      {/* Dropdown Popup Menu */}
      {isOpen && (
        <div
          className={cn(
            "absolute z-50 mt-1 min-w-[160px] max-w-xs rounded-xl bg-[var(--surface-default)] border border-[var(--border-subtle)] shadow-xl p-1 space-y-0.5 animate-in fade-in zoom-in-95 duration-100",
            align === "right" ? "right-0" : "left-0",
            menuClassName
          )}
          role="listbox"
        >
          {/* Optional Search */}
          {searchable && normalizedOptions.length > 5 && (
            <div className="p-1 pb-1.5 border-b border-[var(--border-subtle)]">
              <div className="relative flex items-center">
                <Search
                  size={12}
                  className="absolute left-2 text-[var(--ink-tertiary)] pointer-events-none"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-7 pl-6 pr-2 text-xs bg-[var(--canvas-subtle)] border-none rounded-md text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-1.5 text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] p-0.5"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto space-y-0.5 py-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-[11px] text-[var(--ink-tertiary)] text-center">
                No matching options
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => !opt.disabled && handleSelect(opt.value)}
                    className={cn(
                      "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors select-none",
                      isSelected
                        ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold"
                        : "text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]",
                      opt.disabled && "opacity-40 cursor-not-allowed pointer-events-none"
                    )}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {opt.icon && (
                        <span className="shrink-0">{opt.icon}</span>
                      )}
                      <div className="truncate">
                        <div>{opt.label}</div>
                        {opt.description && (
                          <div className="text-[10px] text-[var(--ink-tertiary)] font-normal truncate">
                            {opt.description}
                          </div>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check
                        size={12}
                        strokeWidth={2.5}
                        className="shrink-0 text-indigo-600 dark:text-indigo-400"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
