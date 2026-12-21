"use client";

import React from "react";
import { Pencil, StickyNote, Trash2 } from "lucide-react";
import { api, PlatformNote } from "@netgarage/api-client";
import { EntitySectionChrome, EmptySection } from "./entity-section";
import { EntitySectionProps } from "./types";

export function EntityNotes({ entityType, entityId, tenantId }: EntitySectionProps) {
  const [notes, setNotes] = React.useState<PlatformNote[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [newContent, setNewContent] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editContent, setEditContent] = React.useState("");

  const fetchNotes = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listPlatformNotes(entityType, entityId, tenantId);
      setNotes(result.items);
    } catch (err: any) {
      setError(err.message || "Failed to load notes");
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, tenantId]);

  React.useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    try {
      await api.createPlatformNote(
        { entity_type: entityType, entity_id: entityId, content: newContent },
        tenantId
      );
      setNewContent("");
      await fetchNotes();
    } catch (err: any) {
      setError(err.message || "Failed to add note");
    }
  };

  const startEdit = (note: PlatformNote) => {
    setEditingId(note.id);
    setEditContent(note.content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditContent("");
  };

  const handleUpdate = async (id: string) => {
    if (!editContent.trim()) return;
    try {
      await api.updatePlatformNote(id, { content: editContent }, tenantId);
      setEditingId(null);
      await fetchNotes();
    } catch (err: any) {
      setError(err.message || "Failed to update note");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this note?")) return;
    try {
      await api.deletePlatformNote(id, tenantId);
      await fetchNotes();
    } catch (err: any) {
      setError(err.message || "Failed to delete note");
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <EntitySectionChrome title="Notes">
      {error && (
        <div className="mb-3 rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-subtle)] px-3 py-2 text-xs text-[var(--status-danger)]">
          {error}
        </div>
      )}

      <form onSubmit={handleCreate} className="mb-4">
        <textarea
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Add a note..."
          rows={3}
          className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--brand-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-subtle)]"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="submit"
            disabled={!newContent.trim() || loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
          >
            <StickyNote size={14} />
            Add Note
          </button>
        </div>
      </form>

      {loading && notes.length === 0 ? (
        <div className="py-8 text-center text-xs text-[var(--ink-tertiary)]">Loading notes...</div>
      ) : notes.length === 0 ? (
        <EmptySection message="No notes yet. Add the first note above." />
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => (
            <li
              key={note.id}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-3"
            >
              {editingId === note.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-inset)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-[var(--brand-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-subtle)]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={cancelEdit}
                      className="rounded-lg border border-[var(--border-default)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleUpdate(note.id)}
                      className="rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--ink-inverse)] hover:bg-[var(--brand-primary-hover)]"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="whitespace-pre-wrap text-sm text-[var(--ink-primary)]">
                    {note.content}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-[var(--ink-tertiary)]">
                      {formatDate(note.created_at)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(note)}
                        aria-label="Edit note"
                        className="rounded p-1 text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(note.id)}
                        aria-label="Delete note"
                        className="rounded p-1 text-[var(--ink-tertiary)] hover:bg-[var(--status-danger-subtle)] hover:text-[var(--status-danger)]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </EntitySectionChrome>
  );
}
