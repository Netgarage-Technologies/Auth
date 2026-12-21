"use client";

import React, { useState, useRef } from "react";
import { Camera, Trash2, Loader2, User } from "lucide-react";
import { apiClient } from "@netgarage/api-client";

export interface AvatarUploadProps {
  value?: string | null;
  name?: string;
  onChange?: (url: string | null) => void;
  size?: "sm" | "md" | "lg" | "xl";
  shape?: "circle" | "rounded";
  entityType?: string;
  tenantId?: string;
  disabled?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: "w-10 h-10 text-xs",
  md: "w-16 h-16 text-sm",
  lg: "w-24 h-24 text-base",
  xl: "w-32 h-32 text-xl",
};

const iconSizes = {
  sm: 14,
  md: 18,
  lg: 24,
  xl: 28,
};

export function AvatarUpload({
  value,
  name = "User",
  onChange,
  size = "lg",
  shape = "circle",
  entityType = "avatar",
  tenantId,
  disabled = false,
  className = "",
}: AvatarUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getInitials = (n: string) => {
    return n
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset file input so same file can be reselected
    e.target.value = "";

    // Validate size (max 5MB for avatars)
    if (file.size > 5 * 1024 * 1024) {
      setError("Avatar size must be less than 5MB.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPEG, WebP, SVG).");
      return;
    }

    setError(null);
    setIsUploading(true);
    setProgress(0);

    try {
      const result = await apiClient.uploadFileToR2(
        file,
        {
          visibility: "public",
          entityType,
          onProgress: (pct: number) => setProgress(pct),
        },
        tenantId
      );

      const resolvedUrl = result.publicUrl || result.downloadUrl;
      onChange?.(resolvedUrl);
    } catch (err: any) {
      console.error("Avatar upload failed:", err);
      setError(err.message || "Failed to upload avatar.");
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange?.(null);
    setError(null);
  };

  const roundedClass = shape === "circle" ? "rounded-full" : "rounded-2xl";

  return (
    <div className={`relative inline-flex flex-col items-center gap-2 ${className}`}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        className="hidden"
        disabled={disabled || isUploading}
      />

      <div
        onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
        className={`group relative overflow-hidden flex items-center justify-center font-semibold cursor-pointer select-none transition-all duration-200 border border-black/10 dark:border-white/10 ${sizeClasses[size]} ${roundedClass} ${
          disabled ? "opacity-60 cursor-not-allowed" : "hover:border-[var(--brand-primary)] hover:shadow-md"
        }`}
        style={{
          backgroundColor: value ? "transparent" : "var(--canvas-inset)",
          color: "var(--ink-primary)",
        }}
      >
        {value ? (
          <img
            src={value}
            alt={name}
            className="w-full h-full object-cover"
            onError={(e) => {
              // Hide broken image and fallback to initials
              (e.target as HTMLElement).style.display = "none";
            }}
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
            {name ? getInitials(name) : <User size={iconSizes[size]} />}
          </div>
        )}

        {/* Hover / Active Overlay */}
        {!disabled && (
          <div
            className={`absolute inset-0 bg-black/50 text-white flex flex-col items-center justify-center gap-1 transition-opacity duration-200 ${
              isUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            {isUploading ? (
              <div className="flex flex-col items-center gap-1">
                <Loader2 className="animate-spin" size={iconSizes[size]} />
                <span className="text-[10px] font-medium">{progress}%</span>
              </div>
            ) : (
              <Camera size={iconSizes[size]} />
            )}
          </div>
        )}
      </div>

      {/* Remove Button for existing avatar */}
      {value && !disabled && !isUploading && (
        <button
          type="button"
          onClick={handleRemove}
          className="text-xs text-neutral-400 hover:text-red-500 flex items-center gap-1 transition-colors px-1 py-0.5"
          title="Remove photo"
        >
          <Trash2 size={12} />
          <span>Remove</span>
        </button>
      )}

      {/* Error Message */}
      {error && (
        <span className="text-[11px] text-red-500 font-normal max-w-[160px] text-center leading-tight">
          {error}
        </span>
      )}
    </div>
  );
}
