"use client";

import * as React from "react";
import { FolderOpen } from "lucide-react";
import { cn } from "./utils";
import { Button } from "./button";

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    variant?: "primary" | "secondary" | "outline";
  } | React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "p-12 sm:p-16 flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--surface-default)]/50 animate-in fade-in duration-150",
        className
      )}
      {...props}
    >
      <div className="w-12 h-12 rounded-2xl bg-[var(--surface-overlay)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-tertiary)] mb-3.5 shadow-2xs">
        {icon || <FolderOpen size={22} />}
      </div>

      <h3 className="text-sm sm:text-base font-bold text-[var(--ink-primary)]">
        {title}
      </h3>

      {description && (
        <p className="text-xs text-[var(--ink-secondary)] max-w-sm mt-1 mb-4 leading-relaxed">
          {description}
        </p>
      )}

      {action && (
        <div className="mt-1">
          {React.isValidElement(action) ? (
            action
          ) : typeof action === "object" && "label" in action ? (
            <Button
              size="sm"
              variant={action.variant || "primary"}
              onClick={action.onClick}
              className="gap-1.5 text-xs bg-[var(--brand-primary)] text-white shadow-2xs font-medium"
            >
              {action.icon}
              {action.label}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
