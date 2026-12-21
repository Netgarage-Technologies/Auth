"use client";

import * as React from "react";
import Link from "next/link";
import { Check, PartyPopper, X } from "lucide-react";
import { api } from "@netgarage/api-client";
import { cn } from "./utils";
import { Button } from "./button";

export interface OnboardingStep {
  id: string;
  title: string;
  description?: string;
  href: string;
  cta: string;
  done: boolean;
  icon?: React.ReactNode;
}

export interface OnboardingChecklistProps {
  steps: OnboardingStep[];
  /** Suffix for the persisted dismissal preference key (`onboarding_dismissed_<storageKey>`). */
  storageKey: string;
  tenantId?: string | null;
  title?: string;
  subtitle?: string;
  className?: string;
}

export function OnboardingChecklist({
  steps,
  storageKey,
  tenantId,
  title = "Get started",
  subtitle = "Work through these steps to set up your workspace.",
  className,
}: OnboardingChecklistProps) {
  const prefKey = `onboarding_dismissed_${storageKey}`;
  const [dismissed, setDismissed] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    if (!tenantId) return;
    let isMounted = true;
    api.getUserPreference(prefKey, tenantId).then((val) => {
      if (isMounted) setDismissed(Boolean(val));
    });
    return () => {
      isMounted = false;
    };
  }, [prefKey, tenantId]);

  const handleDismiss = React.useCallback(() => {
    setDismissed(true);
    if (tenantId) {
      api.setUserPreference(prefKey, true, tenantId);
    }
  }, [prefKey, tenantId]);

  if (dismissed === undefined || dismissed) return null;

  const completed = steps.filter((s) => s.done).length;
  const allDone = completed === steps.length;
  const percent = steps.length === 0 ? 100 : Math.round((completed / steps.length) * 100);

  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-default)] shadow-xs overflow-hidden animate-in fade-in duration-200",
        className
      )}
    >
      <div className="p-5 pb-4 flex items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              {allDone ? "You're all set!" : title}
            </h3>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-subtle)] text-[var(--brand-primary)]">
              {completed} of {steps.length}
            </span>
          </div>
          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
            {allDone
              ? "Every onboarding step is complete. Dismiss this card or revisit it anytime from Settings."
              : subtitle}
          </p>
        </div>
        <button
          onClick={handleDismiss}
          title="Hide this checklist"
          className="shrink-0 p-1.5 rounded-lg text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-overlay)] transition-colors"
        >
          <X size={15} />
        </button>
      </div>

      <div className="px-5">
        <div className="h-1.5 rounded-full bg-[var(--canvas-inset)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {allDone ? (
        <div className="p-5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <PartyPopper size={17} />
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            Your workspace is fully configured — pipeline, quotes, and activities are all live.
          </p>
        </div>
      ) : (
        <ul className="p-3 pt-4 space-y-1">
          {steps.map((step, idx) => (
            <li
              key={step.id}
              className={cn(
                "flex items-center gap-3 rounded-xl p-2.5 transition-colors",
                step.done
                  ? "opacity-60"
                  : "hover:bg-[var(--surface-overlay)]"
              )}
            >
              <div
                className={cn(
                  "w-7 h-7 shrink-0 rounded-full border flex items-center justify-center text-[11px] font-bold",
                  step.done
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : "border-[var(--border-strong)] text-[var(--ink-tertiary)]"
                )}
              >
                {step.done ? <Check size={13} /> : idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    "text-xs font-semibold",
                    step.done
                      ? "text-[var(--ink-tertiary)] line-through"
                      : "text-[var(--ink-primary)]"
                  )}
                >
                  {step.title}
                </p>
                {step.description && !step.done && (
                  <p className="text-[11px] text-[var(--ink-secondary)] truncate">
                    {step.description}
                  </p>
                )}
              </div>
              {step.done ? (
                <span className="text-[11px] font-medium text-emerald-500 shrink-0">Done</span>
              ) : (
                <Link href={step.href} className="shrink-0">
                  <Button size="sm" variant="outline" className="text-xs h-7 px-2.5 gap-1.5">
                    {step.icon}
                    {step.cta}
                  </Button>
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
