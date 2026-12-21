"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Clock,
  Phone,
  Video,
  Mail,
  StickyNote,
  CheckSquare,
  Shield,
  Plus,
  Calendar,
  AlertCircle,
  X,
  Funnel,
  RefreshCw,
  Users,
  Sparkles,
} from "lucide-react";
import {
  api,
  PlatformActivityType,
  PlatformTimelineItem,
} from "@netgarage/api-client";
import { EntitySectionChrome, EmptySection } from "./entity-section";
import { EntitySectionProps } from "./types";

export function EntityTimeline({ entityType, entityId, tenantId }: EntitySectionProps) {
  const [items, setItems] = useState<PlatformTimelineItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters: all | activity | note | task | audit
  const [filterType, setFilterType] = useState<string>("all");

  // Activity Log Form State
  const [showLogForm, setShowLogForm] = useState(false);
  const [activityType, setActivityType] = useState<PlatformActivityType>("call");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [outcome, setOutcome] = useState("connected");
  const [durationMinutes, setDurationMinutes] = useState<number | "">(15);
  const [occurredAt, setOccurredAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchTimeline = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPlatformTimeline(
        {
          entity_type: entityType,
          entity_id: entityId,
          types: filterType !== "all" ? filterType : undefined,
          limit: 100,
        },
        tenantId
      );
      setItems(res.items || []);
    } catch (err: any) {
      setError(err.message || "Failed to load timeline");
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, tenantId, filterType]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setOutcome("connected");
    setDurationMinutes(15);
    setOccurredAt("");
    setFormError(null);
    setShowLogForm(false);
  };

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Activity title is required");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await api.createPlatformActivity(
        {
          entity_type: entityType,
          entity_id: entityId,
          activity_type: activityType,
          title: title.trim(),
          description: description.trim() || undefined,
          outcome: outcome || undefined,
          duration_minutes: typeof durationMinutes === "number" ? durationMinutes : undefined,
          occurred_at: occurredAt ? new Date(occurredAt).toISOString() : undefined,
        },
        tenantId
      );
      resetForm();
      await fetchTimeline();
    } catch (err: any) {
      setFormError(err.message || "Failed to log activity");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getItemIcon = (item: PlatformTimelineItem) => {
    if (item.item_type === "activity") {
      switch (item.subtype) {
        case "call":
          return <Phone size={14} className="text-blue-500" />;
        case "meeting":
          return <Users size={14} className="text-purple-500" />;
        case "email":
          return <Mail size={14} className="text-amber-500" />;
        default:
          return <Sparkles size={14} className="text-indigo-500" />;
      }
    }
    if (item.item_type === "note") {
      return <StickyNote size={14} className="text-emerald-500" />;
    }
    if (item.item_type === "task") {
      return <CheckSquare size={14} className="text-sky-500" />;
    }
    if (item.item_type === "audit") {
      return <Shield size={14} className="text-slate-500" />;
    }
    return <Clock size={14} className="text-[var(--ink-tertiary)]" />;
  };

  const getItemBadge = (item: PlatformTimelineItem) => {
    if (item.item_type === "activity") {
      return (
        <span className="rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2 py-0.2 text-[10px] font-semibold uppercase tracking-wider">
          {item.subtype || "Activity"}
        </span>
      );
    }
    if (item.item_type === "note") {
      return (
        <span className="rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.2 text-[10px] font-semibold uppercase tracking-wider">
          Note
        </span>
      );
    }
    if (item.item_type === "task") {
      return (
        <span className="rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 px-2 py-0.2 text-[10px] font-semibold uppercase tracking-wider">
          Task
        </span>
      );
    }
    if (item.item_type === "audit") {
      return (
        <span className="rounded-full bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20 px-2 py-0.2 text-[10px] font-semibold uppercase tracking-wider">
          Audit
        </span>
      );
    }
    return null;
  };

  return (
    <EntitySectionChrome
      title="Timeline"
      action={
        <div className="flex items-center gap-2">
          {/* Sub-filter tabs */}
          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas-inset)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                filterType === "all"
                  ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-xs"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)]"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterType("activity")}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                filterType === "activity"
                  ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-xs"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)]"
              }`}
            >
              Activities
            </button>
            <button
              type="button"
              onClick={() => setFilterType("note")}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                filterType === "note"
                  ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-xs"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)]"
              }`}
            >
              Notes
            </button>
            <button
              type="button"
              onClick={() => setFilterType("task")}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                filterType === "task"
                  ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-xs"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)]"
              }`}
            >
              Tasks
            </button>
          </div>

          {!showLogForm && (
            <button
              onClick={() => {
                resetForm();
                setShowLogForm(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1 text-xs font-medium text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] shadow-xs"
            >
              <Plus size={13} />
              Log Activity
            </button>
          )}
        </div>
      }
    >
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-subtle)] px-3 py-2 text-xs text-[var(--status-danger)]">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Log Activity Form */}
      {showLogForm && (
        <form
          onSubmit={handleLogActivity}
          className="mb-4 rounded-xl border border-[var(--brand-primary)]/30 bg-[var(--canvas-subtle)] p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
              <Sparkles size={14} className="text-[var(--brand-primary)]" />
              Log Interaction / Activity
            </span>
            <button
              type="button"
              onClick={resetForm}
              className="rounded p-1 text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)]"
            >
              <X size={14} />
            </button>
          </div>

          {formError && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-xs text-red-600">
              {formError}
            </div>
          )}

          {/* Activity Type Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { type: "call", label: "Phone Call", icon: Phone },
              { type: "meeting", label: "Meeting", icon: Users },
              { type: "email", label: "Email Sent", icon: Mail },
              { type: "event", label: "Event", icon: Calendar },
            ].map(({ type, label, icon: Icon }) => (
              <button
                key={type}
                type="button"
                onClick={() => setActivityType(type)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  activityType === type
                    ? "bg-[var(--brand-primary)] text-[var(--ink-inverse)] border-[var(--brand-primary)] shadow-xs"
                    : "bg-[var(--canvas-inset)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <Icon size={12} />
                {label}
              </button>
            ))}
          </div>

          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summary (e.g. Discovery call regarding enterprise pricing)..."
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-3 py-1.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--brand-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-subtle)]"
              autoFocus
            />
          </div>

          <div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Meeting notes, key takeaways, or next steps..."
              rows={3}
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--brand-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-subtle)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[var(--ink-tertiary)]">Outcome:</span>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2 py-1 text-xs text-[var(--ink-primary)] focus:outline-none"
              >
                <option value="connected">Connected / Reached</option>
                <option value="left_voicemail">Left Voicemail</option>
                <option value="no_answer">No Answer</option>
                <option value="rescheduled">Rescheduled</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[var(--ink-tertiary)]">Duration (mins):</span>
              <input
                type="number"
                min={0}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(e.target.value ? Number(e.target.value) : "")
                }
                className="w-16 rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2 py-1 text-xs text-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-[var(--ink-tertiary)]" />
              <input
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2 py-1 text-xs text-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-[var(--border-default)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim() || submitting}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-3 py-1 text-xs font-medium text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
              >
                Save Activity
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Timeline Stream */}
      {loading && items.length === 0 ? (
        <div className="py-8 text-center text-xs text-[var(--ink-tertiary)]">Loading timeline...</div>
      ) : items.length === 0 ? (
        <EmptySection
          message="No timeline events recorded for this entity yet."
          action={
            !showLogForm && (
              <button
                onClick={() => {
                  resetForm();
                  setShowLogForm(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--brand-primary)] text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] shadow-xs"
              >
                <Plus size={14} />
                Log First Activity
              </button>
            )
          }
        />
      ) : (
        <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--border-subtle)]">
          {items.map((item) => (
            <div key={item.id} className="relative group">
              {/* Dot / Icon badge */}
              <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-[var(--surface-default)] border border-[var(--border-default)] flex items-center justify-center shadow-xs">
                {getItemIcon(item)}
              </div>

              {/* Item Card */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-3 hover:border-[var(--border-default)] transition-colors space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-[var(--ink-primary)]">
                      {item.title}
                    </span>
                    {getItemBadge(item)}
                    {item.status && (
                      <span className="rounded px-1.5 py-0.2 text-[10px] font-medium bg-[var(--canvas-inset)] text-[var(--ink-secondary)] capitalize border border-[var(--border-subtle)]">
                        {item.status.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[var(--ink-tertiary)]">
                    {formatDate(item.timestamp)}
                  </span>
                </div>

                {item.description && (
                  <p className="text-xs text-[var(--ink-secondary)] whitespace-pre-wrap leading-relaxed">
                    {item.description}
                  </p>
                )}

                {item.metadata?.duration_minutes ? (
                  <div className="text-[11px] text-[var(--ink-tertiary)] flex items-center gap-1">
                    <Clock size={11} />
                    <span>Duration: {item.metadata.duration_minutes} mins</span>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </EntitySectionChrome>
  );
}
