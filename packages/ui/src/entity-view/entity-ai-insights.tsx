"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Send,
  Plus,
  Copy,
  Check,
  RefreshCw,
  Zap,
  TrendingUp,
  ShieldAlert,
  Mail,
  ChevronRight,
  ArrowRight,
  X,
} from "lucide-react";
import { EntitySectionChrome } from "./entity-section";
import { EntitySectionProps } from "./types";
import {
  api,
  GenerativeUiResponse,
  ActionSuggestion,
  RiskSignal,
  MetricSignal,
} from "@netgarage/api-client";
import { Button } from "../button";
import { Badge } from "../badge";

export function EntityAIInsights({
  entityType,
  entityId,
  tenantId,
  data,
}: EntitySectionProps) {
  const [insights, setInsights] = useState<GenerativeUiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Action execution state
  const [selectedAction, setSelectedAction] = useState<ActionSuggestion | null>(null);
  const [executing, setExecuting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Copied state
  const [copiedDraft, setCopiedDraft] = useState(false);

  useEffect(() => {
    if (!entityId || !entityType) return;
    loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityId, entityType, tenantId]);

  async function loadInsights(isManualRefresh = false) {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      // 1. Fetch CRM context for entity
      let contextData: any = null;
      try {
        contextData = await api.getCrmEntityContext(entityType, entityId, tenantId);
      } catch {
        // Fallback to data passed via props if context endpoint is unavailable
        contextData = {
          entity_type: entityType,
          entity_id: entityId,
          title: data.name || data.title || `${data.first_name || ""} ${data.last_name || ""}`.trim() || "Entity",
          properties: data,
        };
      }

      // 2. Generate Platform AI Insights using Generative UI engine
      const res = await api.generatePlatformAiInsights(
        {
          entity_type: entityType,
          entity_id: entityId,
          title: contextData.title,
          status: contextData.status,
          properties: contextData.properties,
          relationship_score: contextData.relationship_score,
          recent_activities: contextData.recent_activities,
          open_tasks: contextData.open_tasks,
          notes_count: contextData.notes_count,
          quotes: contextData.quotes,
        },
        tenantId
      );

      setInsights(res);
    } catch (err: any) {
      setError(err.message || "Failed to generate AI insights");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function handleExecuteAction(action: ActionSuggestion) {
    if (!tenantId) return;
    setExecuting(true);
    setActionSuccess(null);

    try {
      const res = await api.executePlatformAiAction(
        {
          entity_type: entityType,
          entity_id: entityId,
          action_type: action.action_type,
          action_payload: action.action_payload,
        },
        tenantId
      );

      setActionSuccess(res.message);
      setSelectedAction(null);
      setTimeout(() => setActionSuccess(null), 5000);
      // Refresh insights after executing
      await loadInsights(true);
    } catch (err: any) {
      alert(err.message || "Failed to execute AI action");
    } finally {
      setExecuting(false);
    }
  }

  const handleCopyDraft = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2500);
  };

  const getMetricBadgeStyle = (status: string) => {
    switch (status) {
      case "good":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "warning":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "alert":
        return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      default:
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
    }
  };

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment) {
      case "positive":
        return <Badge variant="default" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Positive Momentum</Badge>;
      case "caution":
        return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20">Action Required</Badge>;
      case "negative":
        return <Badge variant="destructive">High Risk</Badge>;
      default:
        return <Badge variant="outline">Stable Cadence</Badge>;
    }
  };

  return (
    <EntitySectionChrome
      title="Platform AI Intelligence"
      action={
        <div className="flex items-center gap-2">
          {actionSuccess && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium animate-in fade-in">
              <CheckCircle2 size={13} />
              {actionSuccess}
            </span>
          )}
          <button
            onClick={() => loadInsights(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-[var(--brand-primary)]/20 text-[var(--brand-primary)] bg-[var(--brand-subtle)] hover:bg-[var(--brand-primary)]/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
            Regenerate
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="p-8 flex flex-col items-center justify-center gap-2.5 text-[var(--ink-tertiary)]">
          <Loader2 className="animate-spin text-[var(--brand-primary)]" size={24} />
          <span className="text-xs font-medium">Generating Generative UI Insights...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
          <button onClick={() => loadInsights(true)} className="underline font-semibold">
            Retry
          </button>
        </div>
      ) : insights ? (
        <div className="space-y-5">
          {/* Executive Summary Card */}
          <div className="p-4 rounded-2xl border border-[var(--brand-primary)]/20 bg-gradient-to-br from-[var(--brand-subtle)] to-[var(--surface-default)] shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-[var(--brand-primary)] text-[var(--ink-inverse)] flex items-center justify-center shadow-xs">
                  <Sparkles size={14} />
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                  {insights.executive_summary.title}
                </h4>
              </div>
              {getSentimentBadge(insights.executive_summary.sentiment)}
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink-primary)]">
              {insights.executive_summary.summary_text}
            </p>

            {insights.executive_summary.key_takeaways.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-subtle)]/60 grid grid-cols-1 md:grid-cols-3 gap-2">
                {insights.executive_summary.key_takeaways.map((takeaway, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-[var(--surface-default)]/80 border border-[var(--border-subtle)]/60 text-[11px] text-[var(--ink-secondary)] flex items-start gap-1.5"
                  >
                    <span className="text-[var(--brand-primary)] font-bold">•</span>
                    <span>{takeaway}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Metric Signals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {insights.metric_signals.map((metric, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] space-y-1 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                    {metric.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${getMetricBadgeStyle(
                      metric.status
                    )}`}
                  >
                    {metric.value}
                  </span>
                </div>
                <p className="text-[10px] text-[var(--ink-tertiary)] leading-normal">
                  {metric.description}
                </p>
              </div>
            ))}
          </div>

          {/* Action Suggestions & Recommendations */}
          {insights.action_suggestions.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                <Zap size={14} className="text-amber-500" />
                <span>Recommended Next Actions ({insights.action_suggestions.length})</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {insights.action_suggestions.map((action) => (
                  <div
                    key={action.id}
                    className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] hover:border-[var(--brand-primary)]/40 transition-all flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h5 className="text-xs font-semibold text-[var(--ink-primary)]">
                          {action.title}
                        </h5>
                        <Badge
                          variant={action.priority === "high" ? "destructive" : "secondary"}
                          className="text-[10px] uppercase font-mono"
                        >
                          {action.priority}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
                        {action.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-end">
                      <Button
                        size="sm"
                        onClick={() => setSelectedAction(action)}
                        className="gap-1 text-xs h-7 px-3 bg-[var(--brand-primary)] text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)]"
                      >
                        <span>{action.execution_label}</span>
                        <ChevronRight size={13} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Risk Signals & Mitigations */}
          {insights.risk_signals.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                <ShieldAlert size={14} className="text-rose-500" />
                <span>Risk & Signal Radar</span>
              </div>

              <div className="space-y-2">
                {insights.risk_signals.map((risk) => (
                  <div
                    key={risk.id}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      risk.severity === "high"
                        ? "border-rose-200 bg-rose-50/50 text-rose-900"
                        : risk.severity === "medium"
                        ? "border-amber-200 bg-amber-50/50 text-amber-900"
                        : "border-[var(--border-subtle)] bg-[var(--canvas-inset)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{risk.title}</span>
                      <span className="uppercase text-[10px] font-mono font-bold">
                        {risk.severity} Severity
                      </span>
                    </div>
                    <p className="text-[11px] leading-normal">{risk.description}</p>
                    <div className="pt-1 text-[11px] flex items-center gap-1">
                      <span className="font-semibold">Mitigation:</span>
                      <span>{risk.suggested_mitigation}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Draft Outreach Assistant */}
          {insights.draft_outreach && (
            <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail size={15} className="text-[var(--brand-primary)]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                    Contextual Outreach Assistant
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyDraft(insights.draft_outreach!.body)}
                  className="inline-flex items-center gap-1 text-xs text-[var(--brand-primary)] hover:underline font-medium"
                >
                  {copiedDraft ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedDraft ? "Copied to Clipboard!" : "Copy Email Draft"}</span>
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[var(--canvas-inset)] border border-[var(--border-subtle)] space-y-2">
                <div className="text-xs font-semibold text-[var(--ink-primary)]">
                  Subject: <span className="font-normal text-[var(--ink-secondary)]">{insights.draft_outreach.subject}</span>
                </div>
                <div className="text-xs text-[var(--ink-primary)] font-mono whitespace-pre-line leading-relaxed">
                  {insights.draft_outreach.body}
                </div>
              </div>

              {insights.draft_outreach.talking_points.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap text-[11px] text-[var(--ink-tertiary)]">
                  <span className="font-semibold text-[var(--ink-secondary)]">Key Talking Points:</span>
                  {insights.draft_outreach.talking_points.map((pt, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-full bg-[var(--surface-hover)] border border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                      {pt}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}

      {/* Human-in-the-Loop Action Confirmation Modal */}
      {selectedAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[var(--surface-default)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl max-w-md w-full overflow-hidden flex flex-col">
            <div className="p-6 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-[var(--brand-primary)]" />
                <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                  Confirm AI Action Execution
                </h3>
              </div>
              <button
                onClick={() => setSelectedAction(null)}
                className="p-1.5 rounded-lg text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <span className="font-semibold text-[var(--ink-primary)]">{selectedAction.title}</span>
                <p className="text-[var(--ink-secondary)] mt-1">{selectedAction.description}</p>
              </div>

              <div className="p-3 rounded-xl bg-[var(--canvas-inset)] border border-[var(--border-subtle)] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-tertiary)]">
                  Action Payload
                </span>
                <pre className="text-[11px] font-mono text-[var(--ink-primary)] overflow-x-auto">
                  {JSON.stringify(selectedAction.action_payload, null, 2)}
                </pre>
              </div>

              <p className="text-[11px] text-[var(--ink-tertiary)]">
                Executing this action will persist the record in your platform database and link it to this {entityType}.
              </p>
            </div>

            <div className="p-4 bg-[var(--canvas-inset)] border-t border-[var(--border-subtle)] flex items-center justify-end gap-2.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedAction(null)}
                disabled={executing}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => handleExecuteAction(selectedAction)}
                disabled={executing}
                className="gap-1.5 bg-[var(--brand-primary)] text-[var(--ink-inverse)]"
              >
                {executing ? <Loader2 className="animate-spin" size={13} /> : <Check size={13} />}
                <span>{executing ? "Executing..." : "Confirm & Execute"}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </EntitySectionChrome>
  );
}
