"use client";

import React, { useEffect, useState } from "react";
import {
  MoreHorizontal,
  Sparkles,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Info,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "../badge";
import { EntitySectionProps } from "./types";
import { api, CrmRelationshipScore } from "@netgarage/api-client";

export function EntityHeader({
  entityType,
  entityId,
  tenantId,
  data,
  config,
  fieldDefinitions,
  onAction,
}: EntitySectionProps & { onAction?: (actionId: string) => void }) {
  const title =
    data[config.titleField] ??
    (data["first_name"]
      ? `${data["first_name"] || ""} ${data["last_name"] || ""}`.trim()
      : "Untitled");
  const subtitle = config.subtitleField ? data[config.subtitleField] : undefined;
  const status = config.statusField ? data[config.statusField] : undefined;
  const owner = config.ownerField ? data[config.ownerField] : undefined;

  const requiredFields = fieldDefinitions?.filter((f) => f.is_required).length ?? 0;

  // Relationship Health Score state
  const [scoreData, setScoreData] = useState<CrmRelationshipScore | null>(null);
  const [loadingScore, setLoadingScore] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [showScorePopover, setShowScorePopover] = useState(false);

  useEffect(() => {
    if (!tenantId || !entityId || !entityType) return;
    loadScore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId, entityId, entityType]);

  async function loadScore() {
    if (!tenantId || !entityId || !entityType) return;
    setLoadingScore(true);
    try {
      const res = await api.getCrmRelationshipScore(entityType, entityId, tenantId);
      setScoreData(res);
    } catch {
      // Ignore error for non-CRM or uninitialized entities
    } finally {
      setLoadingScore(false);
    }
  }

  async function handleRecalculateScore() {
    if (!tenantId || !entityId || !entityType || recalculating) return;
    setRecalculating(true);
    try {
      const res = await api.recalculateCrmRelationshipScore(entityType, entityId, tenantId);
      setScoreData(res);
    } catch {
      // Ignore
    } finally {
      setRecalculating(false);
    }
  }

  const getHealthBadgeStyle = (status?: string) => {
    switch (status) {
      case "excellent":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "good":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "fair":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "at_risk":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "dormant":
        return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      default:
        return "bg-[var(--surface-hover)] text-[var(--ink-secondary)] border-[var(--border-subtle)]";
    }
  };

  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case "improving":
        return <TrendingUp size={12} className="text-emerald-500" />;
      case "declining":
        return <TrendingDown size={12} className="text-rose-500" />;
      default:
        return <Minus size={12} className="text-[var(--ink-tertiary)]" />;
    }
  };

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] shadow-[var(--shadow-xs)] p-5 relative">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] truncate">
              {title || "Untitled"}
            </h1>
            {status && (
              <Badge variant="secondary" className="capitalize text-xs">
                {String(status)}
              </Badge>
            )}

            {/* Relationship Health Score Indicator */}
            {scoreData && (
              <div className="relative inline-block">
                <button
                  type="button"
                  onClick={() => setShowScorePopover((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-medium border transition-all ${getHealthBadgeStyle(
                    scoreData.health_status
                  )} hover:shadow-xs focus-visible:outline-none`}
                  title="View Relationship Health Score breakdown"
                >
                  <Activity size={13} className="animate-pulse" />
                  <span>
                    Health: <strong className="font-bold">{scoreData.score}/100</strong>
                  </span>
                  <span className="capitalize font-sans font-semibold text-[11px]">
                    • {scoreData.health_status.replace("_", " ")}
                  </span>
                  {getTrendIcon(scoreData.trend)}
                </button>

                {/* Score Breakdown Popover */}
                {showScorePopover && (
                  <div className="absolute left-0 top-full mt-2 w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-overlay)] shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-100 font-sans">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 mb-3">
                      <div className="flex items-center gap-2">
                        <Activity size={15} className="text-[var(--brand-primary)]" />
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                          Relationship Vitality
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={handleRecalculateScore}
                        disabled={recalculating}
                        className="p-1 rounded text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)] transition-colors"
                        title="Recalculate now"
                      >
                        <RefreshCw size={13} className={recalculating ? "animate-spin" : ""} />
                      </button>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      {scoreData.breakdown && (
                        <>
                          <div className="space-y-1">
                            <div className="flex justify-between font-medium text-[var(--ink-primary)]">
                              <span>Recency (30%)</span>
                              <span className="font-mono font-bold">
                                {scoreData.breakdown.recency?.score ?? 0}/100
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--canvas-inset)] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{ width: `${scoreData.breakdown.recency?.score ?? 0}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-[var(--ink-tertiary)]">
                              {scoreData.breakdown.recency?.description}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between font-medium text-[var(--ink-primary)]">
                              <span>Engagement (25%)</span>
                              <span className="font-mono font-bold">
                                {scoreData.breakdown.engagement?.score ?? 0}/100
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--canvas-inset)] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${scoreData.breakdown.engagement?.score ?? 0}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-[var(--ink-tertiary)]">
                              {scoreData.breakdown.engagement?.description}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between font-medium text-[var(--ink-primary)]">
                              <span>Actions & Tasks (15%)</span>
                              <span className="font-mono font-bold">
                                {scoreData.breakdown.tasks?.score ?? 0}/100
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--canvas-inset)] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-purple-500 rounded-full"
                                style={{ width: `${scoreData.breakdown.tasks?.score ?? 0}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-[var(--ink-tertiary)]">
                              {scoreData.breakdown.tasks?.description}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between font-medium text-[var(--ink-primary)]">
                              <span>Pipeline Momentum (15%)</span>
                              <span className="font-mono font-bold">
                                {scoreData.breakdown.momentum?.score ?? 0}/100
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--canvas-inset)] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-amber-500 rounded-full"
                                style={{ width: `${scoreData.breakdown.momentum?.score ?? 0}%` }}
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] text-[var(--ink-tertiary)]">
                      <span>Updated: {new Date(scoreData.computed_at).toLocaleTimeString()}</span>
                      <button
                        type="button"
                        onClick={() => setShowScorePopover(false)}
                        className="text-[var(--brand-primary)] hover:underline font-medium"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {subtitle && (
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">{subtitle}</p>
          )}

          <div className="mt-3 flex items-center gap-4 text-xs text-[var(--ink-tertiary)]">
            {owner && (
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[var(--brand-subtle)] text-[var(--brand-primary)] flex items-center justify-center font-medium">
                  {String(owner).charAt(0).toUpperCase()}
                </span>
                Owner: {String(owner)}
              </span>
            )}
            {requiredFields > 0 && (
              <span>{requiredFields} required fields</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onAction?.("ai-summarize")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--brand-primary)]/20 text-[var(--brand-primary)] bg-[var(--brand-subtle)] hover:bg-[var(--brand-primary)]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            aria-label="AI summarize"
          >
            <Sparkles size={14} />
            Summarize
          </button>
          {config.actions && config.actions.length > 0 && (
            <div className="relative group">
              <button
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--border-default)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                aria-label="Actions"
              >
                <MoreHorizontal size={16} />
              </button>
              <div className="absolute right-0 top-full mt-1 w-44 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-overlay)] shadow-[var(--shadow-md)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                {config.actions.map((action) => (
                  <button
                    key={action.id}
                    onClick={() => onAction?.(action.id)}
                    className="w-full text-left px-3 py-2 text-sm text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] first:rounded-t-lg last:rounded-b-lg"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
