"use client";

import React from "react";

interface EntitySectionChromeProps {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}

export function EntitySectionChrome({ title, children, action }: EntitySectionChromeProps) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] shadow-[var(--shadow-xs)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--canvas-subtle)]">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)] uppercase tracking-wider">
          {title}
        </h3>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

interface EmptySectionProps {
  message: string;
  action?: React.ReactNode;
}

export function EmptySection({ message, action }: EmptySectionProps) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <p className="text-sm text-[var(--ink-tertiary)]">{message}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
