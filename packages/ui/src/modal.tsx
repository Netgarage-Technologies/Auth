"use client";

import * as React from "react";
import { X, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "./utils";
import { Button } from "./button";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  children: React.ReactNode;
  className?: string;
  closeOnEsc?: boolean;
  closeOnBackdropClick?: boolean;
  showCloseButton?: boolean;
}

const SIZE_MAP = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  full: "max-w-5xl",
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = "lg",
  children,
  className,
  closeOnEsc = true,
  closeOnBackdropClick = true,
  showCloseButton = true,
}: ModalProps) {
  React.useEffect(() => {
    if (!isOpen || !closeOnEsc) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeOnEsc, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (closeOnBackdropClick && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={cn(
          "bg-[var(--surface-default)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-150",
          SIZE_MAP[size],
          className
        )}
      >
        {(title || showCloseButton) && (
          <ModalHeader
            title={title}
            subtitle={subtitle}
            icon={icon}
            onClose={showCloseButton ? onClose : undefined}
          />
        )}
        {children}
      </div>
    </div>
  );
}

export function ModalHeader({
  title,
  subtitle,
  icon,
  onClose,
  className,
  children,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  onClose?: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "p-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--surface-overlay)]/40 shrink-0",
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-[var(--brand-subtle)] border border-[var(--brand-primary)]/20 flex items-center justify-center text-[var(--brand-primary)] shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          {title && (
            <h2 className="text-base sm:text-lg font-bold text-[var(--ink-primary)] truncate">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5 truncate">
              {subtitle}
            </p>
          )}
          {children}
        </div>
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] transition-colors shrink-0 ml-2"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}

export function ModalBody({
  children,
  className,
  scrollable = true,
}: {
  children: React.ReactNode;
  className?: string;
  scrollable?: boolean;
}) {
  return (
    <div
      className={cn(
        "p-5 flex-1",
        scrollable && "overflow-y-auto",
        className
      )}
    >
      {children}
    </div>
  );
}

export function ModalFooter({
  children,
  className,
  onCancel,
  cancelText = "Cancel",
  onSubmit,
  submitText = "Save",
  isSubmitting = false,
  submitDisabled = false,
  submitVariant = "primary",
}: {
  children?: React.ReactNode;
  className?: string;
  onCancel?: () => void;
  cancelText?: string;
  onSubmit?: () => void;
  submitText?: string;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  submitVariant?: "primary" | "secondary" | "destructive" | "ghost";
}) {
  return (
    <div
      className={cn(
        "p-4 border-t border-[var(--border-subtle)] bg-[var(--surface-overlay)]/40 flex items-center justify-end gap-2 shrink-0",
        className
      )}
    >
      {children ? (
        children
      ) : (
        <>
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              {cancelText}
            </Button>
          )}
          {onSubmit && (
            <Button
              type="button"
              variant={submitVariant}
              size="sm"
              onClick={onSubmit}
              disabled={submitDisabled || isSubmitting}
              className={
                submitVariant === "primary"
                  ? "bg-[var(--brand-primary)] text-white shadow-2xs font-medium"
                  : ""
              }
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin mr-1.5" size={14} />
              ) : null}
              {submitText}
            </Button>
          )}
        </>
      )}
    </div>
  );
}

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "primary" | "warning";
  isSubmitting?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
  isSubmitting = false,
}: ConfirmDialogProps) {
  const [internalLoading, setInternalLoading] = React.useState(false);
  const loading = isSubmitting || internalLoading;

  const handleConfirm = async () => {
    try {
      setInternalLoading(true);
      await onConfirm();
      onClose();
    } finally {
      setInternalLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      showCloseButton={!loading}
      closeOnBackdropClick={!loading}
    >
      <div className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
              variant === "danger"
                ? "bg-red-500/10 text-red-600 border border-red-500/20"
                : variant === "warning"
                ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                : "bg-[var(--brand-subtle)] text-[var(--brand-primary)] border border-[var(--brand-primary)]/20"
            )}
          >
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--ink-primary)]">
              {title}
            </h3>
            <div className="text-xs text-[var(--ink-secondary)] mt-1">
              {description}
            </div>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)]">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "destructive" : "primary"}
            size="sm"
            onClick={handleConfirm}
            disabled={loading}
            className={
              variant === "danger"
                ? "bg-red-600 hover:bg-red-700 text-white"
                : "bg-[var(--brand-primary)] text-white"
            }
          >
            {loading && <Loader2 className="animate-spin mr-1.5" size={14} />}
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
