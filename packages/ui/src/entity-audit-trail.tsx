"use client";

import React, { useEffect, useState } from "react";
import { History, Loader2, ArrowRight } from "lucide-react";
import { api, CrmAuditHistoryEntry } from "@netgarage/api-client";

const ACTION_LABELS: Record<string, string> = {
  CRM_LEAD_CREATE: "Lead created",
  CRM_LEAD_UPDATE: "Details updated",
  CRM_LEAD_CONVERT: "Converted to opportunity",
  CRM_LEAD_DELETE: "Deleted",
  CRM_CONTACT_CREATE: "Contact created",
  CRM_CONTACT_UPDATE: "Details updated",
  CRM_CONTACT_DELETE: "Deleted",
  CRM_ORG_UPDATE: "Details updated",
  CRM_ORGANIZATION_CREATE: "Account created",
  CRM_OPPORTUNITY_CREATE: "Deal created",
  CRM_OPPORTUNITY_UPDATE: "Details updated",
};

function formatValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  const s = String(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Field-diff audit trail for a CRM entity detail page.
 * Reads structured `changes` payloads written by the update handlers;
 * falls back to the event label for create/convert/delete events.
 */
export function EntityAuditTrail({
  entityType,
  entityId,
  tenantId,
  limit = 50,
}: {
  entityType: "leads" | "contacts" | "organizations" | "opportunities" | "quotes";
  entityId: string;
  tenantId?: string;
  limit?: number;
}) {
  const [entries, setEntries] = useState<CrmAuditHistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getCrmEntityAuditHistory(entityType, entityId, limit, tenantId)
      .then((res) => {
        if (!cancelled) setEntries(res.items);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "Failed to load audit history");
      });
    return () => {
      cancelled = true;
    };
  }, [entityType, entityId, tenantId, limit]);

  if (error) {
    return (
      <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400 text-xs">
        {error}
      </div>
    );
  }

  if (entries === null) {
    return (
      <div className="flex items-center justify-center py-12 text-[var(--ink-tertiary)]">
        <Loader2 size={18} className="animate-spin" />
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-2 text-[var(--ink-tertiary)]">
        <History size={22} />
        <span className="text-xs">No audit history recorded yet.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => (
        <div
          key={entry.id}
          className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)]"
        >
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <span className="text-xs font-semibold text-[var(--ink-primary)]">
              {ACTION_LABELS[entry.action] || entry.action}
            </span>
            <span className="text-[10px] text-[var(--ink-tertiary)] font-mono shrink-0">
              {formatTime(entry.created_at)}
            </span>
          </div>

          {entry.changes.length > 0 ? (
            <div className="space-y-1">
              {entry.changes.map((c) => (
                <div key={c.field} className="flex items-center gap-2 text-[11px] flex-wrap">
                  <span className="font-medium text-[var(--ink-secondary)] min-w-[110px]">
                    {c.field.replace(/_/g, " ")}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-red-500/10 text-red-700 dark:text-red-400 line-through decoration-red-400/50">
                    {formatValue(c.from)}
                  </span>
                  <ArrowRight size={10} className="text-[var(--ink-tertiary)] shrink-0" />
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    {formatValue(c.to)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            entry.payload && (
              <div className="text-[11px] text-[var(--ink-tertiary)] font-mono truncate">
                {Object.entries(entry.payload)
                  .filter(([k]) => !["changes"].includes(k))
                  .slice(0, 4)
                  .map(([k, v]) => `${k}: ${formatValue(v)}`)
                  .join("  •  ")}
              </div>
            )
          )}
        </div>
      ))}
    </div>
  );
}
