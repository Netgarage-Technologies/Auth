"use client";

import React, { useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  FileArchive,
  FileCode,
  File,
  Download,
  Trash2,
  ExternalLink,
  Eye,
  X,
} from "lucide-react";
import { PlatformAttachment } from "@netgarage/api-client";

export interface AttachmentGalleryProps {
  attachments: PlatformAttachment[];
  onDelete?: (attachmentId: string) => Promise<void> | void;
  canDelete?: boolean;
  className?: string;
}

function getFileIcon(mimeType: string, filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase() || "";

  if (mimeType.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "gif", "svg"].includes(ext)) {
    return <ImageIcon className="text-blue-500" size={20} />;
  }
  if (mimeType === "application/pdf" || ext === "pdf") {
    return <FileText className="text-red-500" size={20} />;
  }
  if (
    mimeType.includes("sheet") ||
    mimeType.includes("excel") ||
    mimeType.includes("csv") ||
    ["xls", "xlsx", "csv"].includes(ext)
  ) {
    return <FileSpreadsheet className="text-emerald-500" size={20} />;
  }
  if (
    mimeType.includes("zip") ||
    mimeType.includes("tar") ||
    mimeType.includes("rar") ||
    ["zip", "gz", "tar", "7z"].includes(ext)
  ) {
    return <FileArchive className="text-amber-500" size={20} />;
  }
  if (
    mimeType.includes("json") ||
    mimeType.includes("javascript") ||
    mimeType.includes("typescript") ||
    ["js", "ts", "tsx", "jsx", "json", "rs", "py", "sql"].includes(ext)
  ) {
    return <FileCode className="text-purple-500" size={20} />;
  }
  return <File className="text-neutral-500" size={20} />;
}

function formatBytes(bytes: number, decimals = 1) {
  if (!bytes || bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

export function AttachmentGallery({
  attachments,
  onDelete,
  canDelete = true,
  className = "",
}: AttachmentGalleryProps) {
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const getMediaUrl = (storagePath: string) => {
    const workerUrl =
      process.env.NEXT_PUBLIC_MEDIA_WORKER_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8787";
    return `${workerUrl.replace(/\/+$/, "")}/media/${storagePath.replace(/^\/+/, "")}`;
  };

  const isImage = (mimeType: string, filename: string) => {
    const ext = filename.split(".").pop()?.toLowerCase() || "";
    return (
      mimeType.startsWith("image/") ||
      ["jpg", "jpeg", "png", "webp", "gif", "svg"].includes(ext)
    );
  };

  const handleDelete = async (id: string) => {
    if (!onDelete) return;
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  if (attachments.length === 0) {
    return (
      <div className={`p-8 text-center border border-dashed rounded-xl border-black/10 dark:border-white/10 bg-[var(--surface-pearl)] ${className}`}>
        <p className="text-sm text-[var(--ink-tertiary)]">No attachments uploaded yet.</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {attachments.map((item) => {
          const url = getMediaUrl(item.storage_path);
          const imageCheck = isImage(item.mime_type, item.filename);

          return (
            <div
              key={item.id}
              className="group relative flex flex-col p-3 rounded-xl border border-black/10 dark:border-white/10 bg-[var(--surface-default)] hover:shadow-sm transition-all duration-150"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-black/5 dark:bg-white/5 flex items-center justify-center shrink-0">
                  {getFileIcon(item.mime_type, item.filename)}
                </div>

                <div className="flex-1 min-w-0 pr-1">
                  <h4
                    className="text-xs font-semibold text-[var(--ink-primary)] truncate"
                    title={item.filename}
                  >
                    {item.filename}
                  </h4>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--ink-tertiary)]">
                    <span>{formatBytes(item.size_bytes)}</span>
                    <span>•</span>
                    <span>{new Date(item.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-1 mt-3 pt-2 border-t border-black/5 dark:border-white/5">
                {imageCheck && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewImage(url);
                      setPreviewTitle(item.filename);
                    }}
                    className="p-1.5 text-neutral-500 hover:text-[var(--brand-primary)] rounded-md hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    title="Quick Preview"
                  >
                    <Eye size={14} />
                  </button>
                )}

                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={item.filename}
                  className="p-1.5 text-neutral-500 hover:text-[var(--ink-primary)] rounded-md hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  title="Download / Open file"
                >
                  <Download size={14} />
                </a>

                {canDelete && onDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    className="p-1.5 text-neutral-400 hover:text-red-500 rounded-md hover:bg-red-500/10 transition-colors disabled:opacity-50"
                    title="Remove attachment"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Preview Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-[var(--surface-default)] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between p-4 border-b border-black/10 dark:border-white/10">
              <span className="text-sm font-semibold truncate pr-4 text-[var(--ink-primary)]">
                {previewTitle}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={previewImage}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 text-neutral-500 hover:text-[var(--ink-primary)]"
                  title="Open in new tab"
                >
                  <ExternalLink size={16} />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1 text-neutral-500 hover:text-[var(--ink-primary)]"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-4 flex items-center justify-center overflow-auto max-h-[calc(90vh-60px)] bg-black/5 dark:bg-black/20">
              <img
                src={previewImage}
                alt={previewTitle}
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
