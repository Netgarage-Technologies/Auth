import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--interactive-primary)] text-white shadow hover:opacity-90",
        secondary:
          "border-transparent bg-[var(--interactive-secondary)] text-[var(--ink-primary)] hover:bg-[var(--interactive-secondary-hover)]",
        destructive:
          "border-transparent bg-[var(--status-danger-subtle)] text-[var(--status-danger)] border-[var(--status-danger)]/20",
        success:
          "border-transparent bg-[var(--status-success-subtle)] text-[var(--status-success)] border-[var(--status-success)]/20",
        warning:
          "border-transparent bg-[var(--status-warning-subtle)] text-[var(--status-warning)] border-[var(--status-warning)]/20",
        outline: "text-[var(--ink-primary)] border-[var(--border-default)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
