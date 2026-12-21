"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "./utils";

export interface PageHeaderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  bordered?: boolean;
}

export const PageHeader = React.forwardRef<HTMLDivElement, PageHeaderProps>(
  (
    {
      title,
      subtitle,
      backHref,
      backLabel = "Back",
      actions,
      bordered = true,
      className,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
          bordered && "border-b border-[var(--border-subtle)] pb-3",
          className
        )}
        {...props}
      >
        <div className="min-w-0">
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] mb-1 transition-colors group"
            >
              <ArrowLeft
                size={12}
                className="transition-transform group-hover:-translate-x-0.5"
              />
              <span>{backLabel}</span>
            </Link>
          )}

          <h1 className="text-lg font-bold tracking-tight text-[var(--ink-primary)] leading-tight">
            {title}
          </h1>

          {subtitle && (
            <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5 leading-normal">
              {subtitle}
            </p>
          )}
        </div>

        {(actions || children) && (
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
            {actions}
            {children}
          </div>
        )}
      </div>
    );
  }
);
PageHeader.displayName = "PageHeader";
