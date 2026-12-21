"use client";

import React, { useEffect, useState } from "react";
import { History, ArrowRight, Loader2 } from "lucide-react";
import { api, CrmAuditHistoryEntry } from "@netgarage/api-client";
import { EntitySectionChrome, EmptySection } from "./entity-section";
import { EntitySectionProps } from "./types";

/** Map singular CrmEntityType to the plural table used in audit resources. */
const TABLE_BY_TYPE: Record<string, "leads" | "contacts" | "organizations" | "opportunities" | "quotes"> = {
  lead: "leads",
  contact: "contacts",
  organization: "organizations",
  opportunity: "opportunities",
  quote: "quotes",
};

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

/**
 * Entity audit-history section backed by the dedicated
 * `GET /api/v1/crm/{entity_type}/{id}/audit-history` endpoint, rendering
 * field-level diffs (`from → to`) written by the CRM update handlers.
 */
export function EntityAuditHistory({ entityType, entityId, tenantId }: EntitySectionProps) {
  const [entries, setEntries] = useState<CrmAuditHistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    let cancelled = false;
    setEntries(null);
    setError(null);
    api
      .getCrmEntityAuditHistory(TABLE_BY_TYPE[entityType] || "leads", entityId, 50, tenantId)
      .then((res) => {
        if (!cancelled) setEntries(res.items);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "Failed to load audit history");
      });
    return () => {
      cancelled = true;
    };
  }, [entityType, entityId, tenantId]);

  return (
    <EntitySectionChrome title="Audit History">
      {error ? (
        <div className="py-4 text-sm text-[var(--status-danger)]">{error}</div>
      ) : entries === null ? (
        <div className="flex items-center justify-center py-8 text-[var(--ink-tertiary)]">
          <Loader2 size={18} className="animate-spin" />
        </div>
      ) : entries.length === 0 ? (
        <EmptySection message="No audit events recorded for this entity yet." />
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-start gap-3 text-sm border-b border-[var(--border-subtle)] last:border-0 pb-3 last:pb-0"
            >
              <div className="w-7 h-7 rounded-full bg-[var(--canvas-subtle)] flex items-center justify-center text-[var(--ink-tertiary)] shrink-0">
                <History size={14} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-[var(--ink-primary)]">
                    {ACTION_LABELS[entry.action] || entry.action}
                  </p>
                  <span className="text-[10px] text-[var(--ink-tertiary)] font-mono shrink-0">
                    {entry.created_at ? new Date(entry.created_at).toLocaleString() : ""}
                  </span>
                </div>
                {entry.changes.length > 0 ? (
                  <div className="mt-1.5 space-y-1">
                    {entry.changes.map((c) => (
                      <div key={c.field} className="flex items-center gap-2 text-[11px] flex-wrap">
                        <span className="font-medium text-[var(--ink-secondary)] min-w-[100px]">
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
                    <p className="text-xs text-[var(--ink-tertiary)] truncate mt-0.5">
                      {Object.entries(entry.payload)
                        .filter(([k]) => k !== "changes")
                        .slice(0, 4)
                        .map(([k, v]) => `${k}: ${formatValue(v)}`)
                        .join("  •  ")}
                    </p>
                  )
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </EntitySectionChrome>
  );
}
