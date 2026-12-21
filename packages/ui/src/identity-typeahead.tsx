"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, Building2, User, Target, Loader2 } from "lucide-react";
import { api } from "@netgarage/api-client";

export interface IdentitySuggestionItem {
  id: string;
  entity_type: "lead" | "organization" | "contact";
  title: string;
  subtitle: string;
  email?: string | null;
  organization_id?: string | null;
  contact_id?: string | null;
}

interface IdentityTypeaheadProps {
  value: string;
  onValueChange: (value: string) => void;
  onSelect: (item: IdentitySuggestionItem) => void;
  onQuery?: (q: string) => Promise<IdentitySuggestionItem[]>;
  tenantId?: string;
  placeholder?: string;
  minLength?: number;
}

const ENTITY_META = {
  lead: { icon: Target, label: "Lead", badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  organization: { icon: Building2, label: "Org", badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400" },
  contact: { icon: User, label: "Contact", badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-400" },
} as const;

const DEFAULT_QUERY = (tenantId?: string) => async (q: string): Promise<IdentitySuggestionItem[]> => {
  const res = await api.suggestIdentities(q, 8, tenantId);
  return res.items as IdentitySuggestionItem[];
};

/**
 * Google-style typeahead backed by GET /api/v1/crm/identity/suggest.
 * Renders matched Leads, Organizations and Contacts with one-click pre-fill
 * hooks; keyboard navigable (ArrowUp/Down + Enter, Escape to dismiss).
 */
export function IdentityTypeahead({
  value,
  onValueChange,
  onSelect,
  onQuery,
  tenantId,
  placeholder = "Search leads, accounts, contacts…",
  minLength = 2,
}: IdentityTypeaheadProps) {
  const [items, setItems] = useState<IdentitySuggestionItem[]>([]);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (q.length < minLength) {
      setItems([]);
      setOpen(false);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await (onQuery || DEFAULT_QUERY(tenantId))(q);
        setItems(results);
        setOpen(results.length > 0);
        setHighlight(0);
      } catch {
        setItems([]);
        setOpen(false);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, minLength]);

  function choose(item: IdentitySuggestionItem) {
    onSelect(item);
    setOpen(false);
    setItems([]);
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-tertiary)] pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onFocus={() => items.length > 0 && setOpen(true)}
          onKeyDown={(e) => {
            if (!open || items.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlight((h) => (h + 1) % items.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((h) => (h - 1 + items.length) % items.length);
            } else if (e.key === "Enter" && items[highlight]) {
              e.preventDefault();
              choose(items[highlight]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="w-full pl-8 pr-8 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/50 transition-all"
        />
        {loading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-tertiary)] animate-spin" />
        )}
      </div>

      {open && items.length > 0 && (
        <div className="absolute z-40 mt-1 w-full max-h-72 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-default)] shadow-2xl divide-y divide-[var(--border-subtle)]">
          {items.map((item, i) => {
            const meta = ENTITY_META[item.entity_type] || ENTITY_META.contact;
            const Icon = meta.icon;
            return (
              <button
                key={`${item.entity_type}-${item.id}`}
                type="button"
                onClick={() => choose(item)}
                onMouseEnter={() => setHighlight(i)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  i === highlight ? "bg-[var(--surface-hover)]" : "hover:bg-[var(--surface-hover)]"
                }`}
              >
                <span className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${meta.badgeClass}`}>
                  <Icon size={14} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-[var(--ink-primary)] truncate">{item.title}</span>
                  <span className="block text-[11px] text-[var(--ink-tertiary)] truncate">{item.subtitle}</span>
                </span>
                <span className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded ${meta.badgeClass}`}>
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
