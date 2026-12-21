"use client";

import React from "react";
import {
  CheckSquare,
  Square,
  Plus,
  Calendar,
  AlertCircle,
  Pencil,
  Trash2,
  Clock,
  CheckCircle2,
  X,
  Funnel,
} from "lucide-react";
import {
  api,
  PlatformTask,
  PlatformTaskPriority,
  PlatformTaskStatus,
} from "@netgarage/api-client";
import { EntitySectionChrome, EmptySection } from "./entity-section";
import { EntitySectionProps } from "./types";

export function EntityTasks({ entityType, entityId, tenantId }: EntitySectionProps) {
  const [tasks, setTasks] = React.useState<PlatformTask[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [showAddForm, setShowAddForm] = React.useState(false);
  const [editingTaskId, setEditingTaskId] = React.useState<string | null>(null);

  // Form states
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [priority, setPriority] = React.useState<PlatformTaskPriority>("medium");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "pending" | "completed">("all");

  const fetchTasks = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listPlatformTasks(
        {
          entity_type: entityType,
          entity_id: entityId,
        },
        tenantId
      );
      setTasks(result.items || []);
    } catch (err: any) {
      setError(err.message || "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, tenantId]);

  React.useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDueDate("");
    setPriority("medium");
    setShowAddForm(false);
    setEditingTaskId(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await api.createPlatformTask(
        {
          entity_type: entityType,
          entity_id: entityId,
          title: title.trim(),
          description: description.trim() || undefined,
          due_date: dueDate ? new Date(dueDate).toISOString() : undefined,
          priority,
          status: "pending",
        },
        tenantId
      );
      resetForm();
      await fetchTasks();
    } catch (err: any) {
      setError(err.message || "Failed to create task");
    }
  };

  const startEdit = (task: PlatformTask) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description || "");
    setDueDate(task.due_date ? task.due_date.slice(0, 16) : "");
    setPriority((task.priority as PlatformTaskPriority) || "medium");
    setShowAddForm(false);
  };

  const handleUpdate = async (id: string) => {
    if (!title.trim()) return;

    try {
      await api.updatePlatformTask(
        id,
        {
          title: title.trim(),
          description: description.trim() || null,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          priority,
        },
        tenantId
      );
      resetForm();
      await fetchTasks();
    } catch (err: any) {
      setError(err.message || "Failed to update task");
    }
  };

  const toggleComplete = async (task: PlatformTask) => {
    const isCompleted = task.status === "completed";
    const nextStatus: PlatformTaskStatus = isCompleted ? "pending" : "completed";

    try {
      await api.updatePlatformTask(
        task.id,
        {
          status: nextStatus,
        },
        tenantId
      );
      await fetchTasks();
    } catch (err: any) {
      setError(err.message || "Failed to update task status");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this task?")) return;
    try {
      await api.deletePlatformTask(id, tenantId);
      await fetchTasks();
    } catch (err: any) {
      setError(err.message || "Failed to delete task");
    }
  };

  const filteredTasks = React.useMemo(() => {
    if (statusFilter === "pending") {
      return tasks.filter((t) => t.status !== "completed" && t.status !== "cancelled");
    }
    if (statusFilter === "completed") {
      return tasks.filter((t) => t.status === "completed");
    }
    return tasks;
  }, [tasks, statusFilter]);

  const pendingCount = tasks.filter((t) => t.status !== "completed" && t.status !== "cancelled").length;

  const isOverdue = (dueDateStr?: string | null, status?: string) => {
    if (!dueDateStr || status === "completed" || status === "cancelled") return false;
    return new Date(dueDateStr) < new Date();
  };

  const formatDueDate = (iso: string) => {
    const date = new Date(iso);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case "urgent":
        return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20";
      case "high":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
      case "low":
        return "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20";
      case "medium":
      default:
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
    }
  };

  return (
    <EntitySectionChrome
      title="Tasks"
      action={
        <div className="flex items-center gap-2">
          {tasks.length > 0 && (
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas-inset)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`rounded px-2 py-0.5 font-medium transition-colors ${
                  statusFilter === "all"
                    ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)]"
                }`}
              >
                All ({tasks.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("pending")}
                className={`rounded px-2 py-0.5 font-medium transition-colors ${
                  statusFilter === "pending"
                    ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)]"
                }`}
              >
                Open ({pendingCount})
              </button>
            </div>
          )}
          {!showAddForm && !editingTaskId && (
            <button
              onClick={() => {
                resetForm();
                setShowAddForm(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1 text-xs font-medium text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] shadow-xs"
            >
              <Plus size={13} />
              Add Task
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

      {/* Add Task Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="mb-4 rounded-xl border border-[var(--brand-primary)]/30 bg-[var(--canvas-subtle)] p-4 shadow-sm"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
              <CheckSquare size={14} className="text-[var(--brand-primary)]" />
              New Task
            </span>
            <button
              type="button"
              onClick={resetForm}
              className="rounded p-1 text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)]"
            >
              <X size={14} />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to be done?..."
                className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-3 py-1.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--brand-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-subtle)]"
                autoFocus
              />
            </div>

            <div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description or details (optional)..."
                rows={2}
                className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--brand-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-subtle)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Calendar size={13} className="text-[var(--ink-tertiary)]" />
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2 py-1 text-xs text-[var(--ink-primary)] focus:border-[var(--brand-focus)] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[var(--ink-tertiary)]">Priority:</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PlatformTaskPriority)}
                  className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2 py-1 text-xs text-[var(--ink-primary)] focus:border-[var(--brand-focus)] focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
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
                  disabled={!title.trim() || loading}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-3 py-1 text-xs font-medium text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                >
                  Save Task
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {loading && tasks.length === 0 ? (
        <div className="py-8 text-center text-xs text-[var(--ink-tertiary)]">Loading tasks...</div>
      ) : filteredTasks.length === 0 ? (
        <EmptySection
          message={
            statusFilter === "completed"
              ? "No completed tasks."
              : statusFilter === "pending"
              ? "All tasks completed! Great job."
              : "No tasks linked to this entity yet."
          }
          action={
            !showAddForm &&
            statusFilter === "all" && (
              <button
                onClick={() => {
                  resetForm();
                  setShowAddForm(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--brand-primary)] text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] shadow-xs"
              >
                <Plus size={14} />
                Create First Task
              </button>
            )
          }
        />
      ) : (
        <ul className="space-y-2">
          {filteredTasks.map((task) => {
            const completed = task.status === "completed";
            const overdue = isOverdue(task.due_date, task.status);
            const isEditing = editingTaskId === task.id;

            if (isEditing) {
              return (
                <li
                  key={task.id}
                  className="rounded-xl border border-[var(--brand-primary)]/40 bg-[var(--canvas-subtle)] p-3 shadow-xs space-y-2.5"
                >
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2.5 py-1 text-sm text-[var(--ink-primary)] focus:border-[var(--brand-focus)] focus:outline-none"
                  />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description (optional)..."
                    rows={2}
                    className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2.5 py-1 text-xs text-[var(--ink-primary)] focus:border-[var(--brand-focus)] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="datetime-local"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2 py-0.5 text-xs text-[var(--ink-primary)]"
                      />
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as PlatformTaskPriority)}
                        className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-2 py-0.5 text-xs text-[var(--ink-primary)]"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={resetForm}
                        className="rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleUpdate(task.id)}
                        disabled={!title.trim()}
                        className="rounded-lg bg-[var(--brand-primary)] px-2.5 py-1 text-xs font-medium text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={task.id}
                className={`group flex items-start gap-3 rounded-lg border p-3 transition-all ${
                  completed
                    ? "border-[var(--border-subtle)] bg-[var(--canvas-inset)] opacity-60"
                    : "border-[var(--border-subtle)] bg-[var(--canvas-subtle)] hover:border-[var(--border-default)]"
                }`}
              >
                {/* Complete checkbox button */}
                <button
                  type="button"
                  onClick={() => toggleComplete(task)}
                  className="mt-0.5 shrink-0 text-[var(--ink-tertiary)] hover:text-[var(--brand-primary)] transition-colors"
                  aria-label={completed ? "Mark pending" : "Mark completed"}
                >
                  {completed ? (
                    <CheckSquare size={16} className="text-emerald-500 fill-emerald-500/10" />
                  ) : (
                    <Square size={16} />
                  )}
                </button>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-sm font-medium ${
                        completed
                          ? "line-through text-[var(--ink-tertiary)]"
                          : "text-[var(--ink-primary)]"
                      }`}
                    >
                      {task.title}
                    </span>

                    {/* Priority Badge */}
                    <span
                      className={`rounded-full border px-1.5 py-0.2 text-[10px] font-semibold uppercase tracking-wider ${getPriorityBadge(
                        task.priority
                      )}`}
                    >
                      {task.priority}
                    </span>

                    {/* Overdue / Due Badge */}
                    {task.due_date && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                          overdue
                            ? "bg-red-500/10 text-red-600 dark:text-red-400 font-semibold"
                            : "text-[var(--ink-tertiary)] bg-[var(--canvas-inset)]"
                        }`}
                      >
                        {overdue ? <AlertCircle size={11} /> : <Clock size={11} />}
                        {overdue ? "Overdue: " : "Due: "}
                        {formatDueDate(task.due_date)}
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p className="mt-1 text-xs text-[var(--ink-secondary)] whitespace-pre-wrap">
                      {task.description}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => startEdit(task)}
                    className="rounded p-1 text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    title="Edit task"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="rounded p-1 text-[var(--ink-tertiary)] hover:bg-[var(--status-danger-subtle)] hover:text-[var(--status-danger)]"
                    title="Delete task"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </EntitySectionChrome>
  );
}
