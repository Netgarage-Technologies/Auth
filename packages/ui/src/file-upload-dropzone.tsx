"use client";

import React, { useState, useRef, useCallback } from "react";
import { UploadCloud, File, X, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { apiClient, PlatformFileResponse } from "@netgarage/api-client";

export interface FileUploadDropzoneProps {
  onUploadComplete?: (files: PlatformFileResponse[]) => void;
  entityType?: string;
  visibility?: "public" | "private";
  maxSizeMB?: number;
  multiple?: boolean;
  accept?: string;
  tenantId?: string;
  disabled?: boolean;
  className?: string;
}

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "completed" | "error";
  error?: string;
  result?: PlatformFileResponse;
}

function formatBytes(bytes: number, decimals = 1) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

export function FileUploadDropzone({
  onUploadComplete,
  entityType = "attachment",
  visibility = "private",
  maxSizeMB = 25,
  multiple = true,
  accept,
  tenantId,
  disabled = false,
  className = "",
}: FileUploadDropzoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      if (disabled) return;

      const newItems: UploadItem[] = Array.from(files).map((f) => ({
        id: `${f.name}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        file: f,
        progress: 0,
        status: "uploading",
      }));

      setUploadQueue((prev) => [...prev, ...newItems]);

      const completedResults: PlatformFileResponse[] = [];

      for (const item of newItems) {
        // Size validation
        if (item.file.size > maxSizeMB * 1024 * 1024) {
          setUploadQueue((prev) =>
            prev.map((i) =>
              i.id === item.id
                ? { ...i, status: "error", error: `File exceeds maximum limit of ${maxSizeMB}MB` }
                : i
            )
          );
          continue;
        }

        try {
          const res = await apiClient.uploadFileToR2(
            item.file,
            {
              visibility,
              entityType,
              onProgress: (pct: number) => {
                setUploadQueue((prev) =>
                  prev.map((i) => (i.id === item.id ? { ...i, progress: pct } : i))
                );
              },
            },
            tenantId
          );

          completedResults.push(res.file);

          setUploadQueue((prev) =>
            prev.map((i) =>
              i.id === item.id ? { ...i, status: "completed", progress: 100, result: res.file } : i
            )
          );
        } catch (err: any) {
          console.error("Direct upload failed for", item.file.name, err);
          setUploadQueue((prev) =>
            prev.map((i) =>
              i.id === item.id
                ? { ...i, status: "error", error: err.message || "Upload failed." }
                : i
            )
          );
        }
      }

      if (completedResults.length > 0) {
        onUploadComplete?.(completedResults);
      }
    },
    [disabled, entityType, maxSizeMB, onUploadComplete, tenantId, visibility]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || !e.dataTransfer.files.length) return;
    processFiles(e.dataTransfer.files);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      processFiles(e.target.files);
    }
    e.target.value = "";
  };

  const removeQueueItem = (id: string) => {
    setUploadQueue((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <div className={`flex flex-col gap-3 w-full ${className}`}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleInputChange}
        multiple={multiple}
        accept={accept}
        className="hidden"
        disabled={disabled}
      />

      <div
        onClick={() => !disabled && fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
          isDragOver
            ? "border-[var(--brand-primary)] bg-[var(--brand-subtle)] scale-[1.005]"
            : "border-black/10 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30 bg-[var(--surface-pearl)]"
        } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        <div className="w-12 h-12 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center mb-3 text-[var(--brand-primary)]">
          <UploadCloud size={24} />
        </div>
        <p className="text-sm font-medium text-[var(--ink-primary)] text-center">
          <span className="text-[var(--brand-primary)] font-semibold">Click to upload</span> or drag and drop
        </p>
        <p className="text-xs text-[var(--ink-tertiary)] mt-1 text-center">
          R2 Cloud Storage • Max file size: {maxSizeMB}MB {multiple ? "• Multi-file upload supported" : ""}
        </p>
      </div>

      {/* Upload Progress Queue */}
      {uploadQueue.length > 0 && (
        <div className="flex flex-col gap-2 mt-1">
          {uploadQueue.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3 rounded-lg border border-black/10 dark:border-white/10 bg-[var(--surface-default)] shadow-xs"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1 pr-4">
                <div className="p-2 rounded-md bg-black/5 dark:bg-white/5 text-[var(--ink-secondary)]">
                  <File size={18} />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-medium text-[var(--ink-primary)] truncate">
                    {item.file.name}
                  </span>
                  <span className="text-[10px] text-[var(--ink-tertiary)]">
                    {formatBytes(item.file.size)}
                  </span>

                  {/* Progress Bar */}
                  {item.status === "uploading" && (
                    <div className="w-full bg-black/10 dark:bg-white/10 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div
                        className="bg-[var(--brand-primary)] h-full transition-all duration-150 rounded-full"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}

                  {/* Error display */}
                  {item.status === "error" && (
                    <span className="text-[10px] text-red-500 mt-0.5">{item.error}</span>
                  )}
                </div>
              </div>

              {/* Status Icons */}
              <div className="flex items-center gap-2">
                {item.status === "uploading" && (
                  <div className="flex items-center gap-1 text-xs text-[var(--brand-primary)]">
                    <Loader2 size={14} className="animate-spin" />
                    <span className="text-[10px] font-medium">{item.progress}%</span>
                  </div>
                )}
                {item.status === "completed" && (
                  <CheckCircle2 size={16} className="text-emerald-500" />
                )}
                {item.status === "error" && (
                  <AlertCircle size={16} className="text-red-500" />
                )}
                <button
                  type="button"
                  onClick={() => removeQueueItem(item.id)}
                  className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
