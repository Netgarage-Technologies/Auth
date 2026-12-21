import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "./utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--interactive-primary)] text-white shadow-[var(--shadow-sm)] hover:bg-[var(--interactive-primary-hover)] active:bg-[var(--interactive-primary-active)]",
        secondary:
          "bg-[var(--interactive-secondary)] text-[var(--ink-primary)] border border-[var(--border-subtle)] shadow-[var(--shadow-xs)] hover:bg-[var(--interactive-secondary-hover)] hover:border-[var(--border-default)]",
        outline:
          "border border-[var(--border-default)] bg-transparent text-[var(--ink-primary)] hover:bg-[var(--canvas-subtle)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]",
        ghost:
          "bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--canvas-subtle)] hover:text-[var(--ink-primary)]",
        destructive:
          "bg-[var(--status-danger-subtle)] text-[var(--status-danger)] border border-[var(--status-danger)]/20 hover:bg-[var(--status-danger)] hover:text-white",
        link:
          "text-[var(--interactive-primary)] underline-offset-4 hover:underline p-0 h-auto font-normal",
      },
      size: {
        default: "h-9 rounded-lg px-4 py-2 text-sm gap-2",
        sm: "h-8 rounded-md px-3 text-xs gap-1.5",
        lg: "h-11 rounded-xl px-6 text-base gap-2.5",
        icon: "h-9 w-9 rounded-lg p-0 flex items-center justify-center",
        "icon-sm": "h-8 w-8 rounded-md p-0 flex items-center justify-center",
        "icon-circle": "h-11 w-11 rounded-full p-0 flex items-center justify-center",
      },
      shape: {
        default: "",
        pill: "rounded-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
      shape: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, shape, asChild = false, isLoading = false, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    if (asChild) {
      return (
        <Comp
          className={cn(buttonVariants({ variant, size, shape, className }))}
          ref={ref}
          {...props}
        >
          {children}
        </Comp>
      );
    }

    return (
      <button
        className={cn(buttonVariants({ variant, size, shape, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
