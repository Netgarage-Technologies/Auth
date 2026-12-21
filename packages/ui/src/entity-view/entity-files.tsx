"use client";

import React from "react";
import { api, PlatformAttachment, PlatformFileResponse } from "@netgarage/api-client";
import { EntitySectionChrome } from "./entity-section";
import { EntitySectionProps } from "./types";
import { FileUploadDropzone } from "../file-upload-dropzone";
import { AttachmentGallery } from "../attachment-gallery";

export function EntityFiles({ entityType, entityId, tenantId }: EntitySectionProps) {
  const [attachments, setAttachments] = React.useState<PlatformAttachment[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const fetchAttachments = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listPlatformAttachments(entityType, entityId, tenantId);
      setAttachments(result.items);
    } catch (err: any) {
      setError(err.message || "Failed to load attachments");
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, tenantId]);

  React.useEffect(() => {
    fetchAttachments();
  }, [fetchAttachments]);

  const handleUploadComplete = async (uploadedFiles: PlatformFileResponse[]) => {
    setError(null);
    try {
      for (const file of uploadedFiles) {
        await api.createPlatformAttachment(
          { entity_type: entityType, entity_id: entityId, file_id: file.id },
          tenantId
        );
      }
      await fetchAttachments();
    } catch (err: any) {
      setError(err.message || "Failed to attach file to entity.");
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await api.deletePlatformAttachment(id, tenantId);
      await fetchAttachments();
    } catch (err: any) {
      setError(err.message || "Failed to remove attachment");
    }
  };

  return (
    <EntitySectionChrome title="Files & Attachments">
      {error && (
        <div className="mb-3 rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-subtle)] px-3 py-2 text-xs text-[var(--status-danger)]">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-4">
        <FileUploadDropzone
          onUploadComplete={handleUploadComplete}
          entityType={entityType}
          visibility="private"
          tenantId={tenantId}
          maxSizeMB={50}
        />

        {loading && attachments.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--ink-tertiary)]">
            Loading attachments...
          </div>
        ) : (
          <AttachmentGallery
            attachments={attachments}
            onDelete={handleRemove}
            canDelete={true}
          />
        )}
      </div>
    </EntitySectionChrome>
  );
}
