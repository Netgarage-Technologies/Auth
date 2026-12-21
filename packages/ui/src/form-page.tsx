"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { Button } from "./button";
import { Badge } from "./badge";
import { cn } from "./utils";

export interface FormPageLayoutProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode | React.ElementType;
  badge?: { label: string; variant?: "default" | "secondary" | "success" | "warning" | "destructive" | "outline" } | string;
  backHref?: string;
  onBack?: () => void;
  onSubmit?: (e: React.FormEvent) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  submitLabel?: string;
  submittingLabel?: string;
  cancelLabel?: string;
  error?: string | null;
  success?: string | null;
  secondaryActions?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: "md" | "lg" | "xl" | "2xl" | "4xl" | "5xl" | "full";
  hasUnsavedChanges?: boolean;
  className?: string;
}

export function FormPageLayout({
  title,
  subtitle,
  icon: IconComponent,
  badge,
  backHref,
  onBack,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitDisabled = false,
  submitLabel = "Save & Submit",
  submittingLabel = "Saving...",
  cancelLabel = "Cancel",
  error,
  success,
  secondaryActions,
  children,
  maxWidth = "5xl",
  hasUnsavedChanges = false,
  className,
}: FormPageLayoutProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      handleBack();
    }
  };

  const maxWClass = {
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "4xl": "max-w-4xl",
    "5xl": "max-w-5xl",
    full: "max-w-full",
  }[maxWidth] || "max-w-5xl";

  const renderIcon = () => {
    if (!IconComponent) return null;
    if (React.isValidElement(IconComponent)) return IconComponent;
    const Comp = IconComponent as React.ElementType;
    return <Comp size={20} className="text-[var(--brand-primary)]" />;
  };

  const renderBadge = () => {
    if (!badge) return null;
    if (typeof badge === "string") {
      return (
        <Badge variant="outline" className="text-xs font-mono">
          {badge}
        </Badge>
      );
    }
    return (
      <Badge variant={badge.variant || "outline"} className="text-xs font-mono">
        {badge.label}
      </Badge>
    );
  };

  return (
    <div className="min-h-full flex flex-col bg-[var(--canvas-subtle)] text-[var(--ink-primary)]">
      {/* Top Breadcrumb & Actions Bar */}
      <header className="sticky top-0 z-20 bg-[var(--surface-default)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] shadow-[var(--shadow-2xs)] px-4 sm:px-6 py-3.5">
        <div className={cn("mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3", maxWClass)}>
          {/* Left: Back Arrow + Entity Context */}
          <div className="flex items-center gap-3 min-w-0">
            {backHref ? (
              <Link
                href={backHref}
                className="w-8 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-default)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--canvas-subtle)] transition-all shrink-0 cursor-pointer"
                title="Go back"
              >
                <ArrowLeft size={16} />
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleBack}
                className="w-8 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-default)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--canvas-subtle)] transition-all shrink-0 cursor-pointer"
                title="Go back"
              >
                <ArrowLeft size={16} />
              </button>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {IconComponent && (
                  <div className="w-6 h-6 rounded-lg bg-[var(--brand-subtle)] flex items-center justify-center shrink-0">
                    {renderIcon()}
                  </div>
                )}
                <h1 className="text-base sm:text-lg font-bold text-[var(--ink-primary)] tracking-tight truncate">
                  {title}
                </h1>
                {renderBadge()}
                {hasUnsavedChanges && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                    Unsaved changes
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-[var(--ink-tertiary)] mt-0.5 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {secondaryActions}
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="pill"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="text-xs border-[var(--border-subtle)] hover:bg-[var(--canvas-subtle)]"
            >
              {cancelLabel}
            </Button>
            {onSubmit && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                shape="pill"
                disabled={isSubmitting || submitDisabled}
                onClick={onSubmit as any}
                className="bg-[var(--interactive-primary)] text-white shadow-2xs font-medium text-xs px-4"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={13} className="animate-spin mr-1.5" />
                    <span>{submittingLabel}</span>
                  </>
                ) : (
                  <span>{submitLabel}</span>
                )}
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 sm:px-6 py-6 w-full">
        <div className={cn("mx-auto space-y-6 pb-20", maxWClass, className)}>
          {/* Notifications */}
          {error && (
            <div className="p-4 rounded-2xl border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-start gap-2.5 shadow-2xs">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-semibold block">Submission Error</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {success && (
            <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2.5 shadow-2xs">
              <CheckCircle2 size={16} className="shrink-0" />
              <span className="font-semibold">{success}</span>
            </div>
          )}

          {/* Form Content */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onSubmit && !isSubmitting && !submitDisabled) onSubmit(e);
            }}
            className="space-y-6"
          >
            {children}

            {/* Bottom Actions Bar */}
            <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div className="text-[11px] text-[var(--ink-tertiary)] flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 text-[10px] bg-[var(--canvas-inset)] border border-[var(--border-subtle)] rounded text-[var(--ink-secondary)] font-mono">
                  Esc
                </kbd>
                <span>to cancel</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  shape="pill"
                  onClick={handleCancel}
                  disabled={isSubmitting}
                  className="text-xs"
                >
                  {cancelLabel}
                </Button>
                {onSubmit && (
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    shape="pill"
                    disabled={isSubmitting || submitDisabled}
                    className="bg-[var(--interactive-primary)] text-white shadow-2xs font-medium text-xs px-5"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={13} className="animate-spin mr-1.5" />
                        <span>{submittingLabel}</span>
                      </>
                    ) : (
                      <span>{submitLabel}</span>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export interface FormSectionProps {
  title: string;
  description?: string;
  subtitle?: string;
  icon?: React.ElementType;
  badge?: string;
  children: React.ReactNode;
  className?: string;
  columns?: 1 | 2 | 3 | 4;
}

export function FormSection({
  title,
  description,
  subtitle,
  icon: IconComp,
  badge,
  children,
  className,
  columns = 2,
}: FormSectionProps) {
  const descText = description || subtitle;
  const colClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  }[columns] || "grid-cols-1 sm:grid-cols-2";

  return (
    <div className={cn("rounded-2xl md:rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5 sm:p-6 shadow-[var(--shadow-xs)] space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5">
          {IconComp && (
            <div className="w-7 h-7 rounded-lg bg-[var(--brand-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
              <IconComp size={15} />
            </div>
          )}
          <div>
            <h3 className="text-sm font-bold text-[var(--ink-primary)] tracking-tight">
              {title}
            </h3>
            {descText && (
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                {descText}
              </p>
            )}
          </div>
        </div>
        {badge && (
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--canvas-inset)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] font-mono">
            {badge}
          </span>
        )}
      </div>

      {/* Fields Grid */}
      <div className={cn("grid gap-4 pt-1", colClass)}>
        {children}
      </div>
    </div>
  );
}

export interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  helpText?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  colSpan?: 1 | 2 | 3 | "full";
}

export function FormField({
  label,
  required = false,
  error,
  helpText,
  description,
  children,
  className,
  colSpan = 1,
}: FormFieldProps) {
  const displayHelp = helpText || description;
  const spanClass = {
    1: "",
    2: "sm:col-span-2",
    3: "sm:col-span-2 lg:col-span-3",
    full: "sm:col-span-full",
  }[colSpan] || "";

  return (
    <div className={cn("space-y-1.5", spanClass, className)}>
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-[var(--ink-primary)]">
          {label} {required && <span className="text-red-500 font-bold">*</span>}
        </label>
        {displayHelp && (
          <span className="text-[10px] text-[var(--ink-tertiary)]">{displayHelp}</span>
        )}
      </div>
      <div>{children}</div>
      {error && (
        <p className="text-[11px] font-medium text-red-500 flex items-center gap-1 mt-1">
          <ShieldAlert size={12} className="shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
