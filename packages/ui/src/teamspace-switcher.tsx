"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Users,
  Globe,
  Plus,
  Check,
  ChevronDown,
  Settings,
  Target,
  Zap,
  Shield,
  Briefcase,
  Building2,
  Rocket,
  Flame,
  Layers,
  X,
  Sparkles,
} from "lucide-react";
import { useTeamspace } from "./teamspace-context";
import { cn } from "./utils";
import Link from "next/link";
import { Button } from "./button";

const ICON_MAP: Record<string, React.ElementType> = {
  Target,
  Globe,
  Zap,
  Shield,
  Briefcase,
  Building2,
  Rocket,
  Flame,
  Layers,
  Users,
};

const COLOR_MAP: Record<string, { bg: string; text: string; border: string; badge: string }> = {
  indigo: {
    bg: "bg-indigo-500/10 dark:bg-indigo-500/20",
    text: "text-indigo-600 dark:text-indigo-400",
    border: "border-indigo-500/30",
    badge: "bg-indigo-500",
  },
  emerald: {
    bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
    text: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-500/30",
    badge: "bg-emerald-500",
  },
  purple: {
    bg: "bg-purple-500/10 dark:bg-purple-500/20",
    text: "text-purple-600 dark:text-purple-400",
    border: "border-purple-500/30",
    badge: "bg-purple-500",
  },
  amber: {
    bg: "bg-amber-500/10 dark:bg-amber-500/20",
    text: "text-amber-600 dark:text-amber-400",
    border: "border-amber-500/30",
    badge: "bg-amber-500",
  },
  rose: {
    bg: "bg-rose-500/10 dark:bg-rose-500/20",
    text: "text-rose-600 dark:text-rose-400",
    border: "border-rose-500/30",
    badge: "bg-rose-500",
  },
  blue: {
    bg: "bg-blue-500/10 dark:bg-blue-500/20",
    text: "text-blue-600 dark:text-blue-400",
    border: "border-blue-500/30",
    badge: "bg-blue-500",
  },
};

export interface TeamspaceSwitcherProps {
  className?: string;
  manageHref?: string;
  variant?: "topbar" | "sidebar" | "compact";
}

export function TeamspaceSwitcher({
  className,
  manageHref = "/settings/teamspaces",
  variant = "topbar",
}: TeamspaceSwitcherProps) {
  const {
    teamspaces,
    currentTeamspace,
    isGlobalView,
    setTeamspace,
    createTeamspace,
  } = useTeamspace();

  const [isOpen, setIsOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTsName, setNewTsName] = useState("");
  const [newTsDescription, setNewTsDescription] = useState("");
  const [newTsColor, setNewTsColor] = useState("indigo");
  const [newTsIcon, setNewTsIcon] = useState("Target");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTsName.trim()) return;
    setIsSubmitting(true);
    try {
      await createTeamspace({
        name: newTsName.trim(),
        description: newTsDescription.trim() || undefined,
        color: newTsColor,
        icon: newTsIcon,
      });
      setNewTsName("");
      setNewTsDescription("");
      setIsCreateModalOpen(false);
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to create teamspace:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentColorStyle = currentTeamspace
    ? COLOR_MAP[currentTeamspace.color] || COLOR_MAP.indigo
    : null;
  const CurrentIcon = currentTeamspace
    ? ICON_MAP[currentTeamspace.icon] || Target
    : Globe;

  return (
    <div ref={containerRef} className={cn("relative inline-block select-none w-full", className)}>
      {/* Switcher Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center gap-2 rounded-lg transition-all cursor-pointer border text-left",
          variant === "topbar" &&
            "h-8 px-2.5 bg-white/5 hover:bg-white/10 border-white/10 text-white shadow-2xs hover:border-white/20",
          variant === "sidebar" &&
            "w-full h-8.5 px-2.5 bg-white/[0.06] hover:bg-white/[0.12] border-white/10 hover:border-white/20 text-white shadow-xs",
          variant === "compact" &&
            "h-7 px-2 bg-white/5 hover:bg-white/10 border-white/10 text-white text-xs",
          isOpen && "ring-1 ring-indigo-500 border-indigo-500/80 bg-white/[0.12]"
        )}
        title="Switch CRM Teamspace (Zoho CRM Scoping)"
        aria-label="Switch CRM Teamspace"
        aria-expanded={isOpen}
      >
        {/* Active Icon Capsule */}
        <div
          className={cn(
            "w-5 h-5 rounded-md flex items-center justify-center shrink-0 border text-[11px]",
            isGlobalView
              ? "bg-white/10 text-white/80 border-white/15"
              : currentColorStyle
              ? `${currentColorStyle.bg} ${currentColorStyle.text} ${currentColorStyle.border}`
              : "bg-indigo-500/20 text-indigo-400 border-indigo-500/30"
          )}
        >
          <CurrentIcon size={12} strokeWidth={2.2} />
        </div>

        {/* Teamspace Name */}
        <div className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-xs font-semibold text-white truncate tracking-tight">
              {isGlobalView ? "All Teamspaces" : currentTeamspace?.name}
            </span>
            {!isGlobalView && (
              <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-white/10 text-white/70 border border-white/10 shrink-0">
                {currentTeamspace?.member_count || 1}
              </span>
            )}
          </div>
        </div>

        <ChevronDown
          size={12}
          className={cn(
            "shrink-0 text-white/40 transition-transform duration-150 ml-0.5",
            isOpen && "rotate-180 text-white"
          )}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 z-50 mt-1.5 w-72 rounded-xl bg-[#141518] border border-white/15 shadow-2xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100 backdrop-blur-xl text-white">
          {/* Header */}
          <div className="px-2.5 py-1.5 border-b border-white/10 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                CRM Teamspaces
              </span>
              <p className="text-[10px] text-white/40">
                Isolated pipelines & team data
              </p>
            </div>
            <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded-full bg-white/10 text-white/70 border border-white/10">
              {teamspaces.length} teams
            </span>
          </div>

          {/* Teamspaces List */}
          <div className="max-h-60 overflow-y-auto space-y-0.5 py-1">
            {teamspaces.map((ts) => {
              const isSelected = currentTeamspace?.id === ts.id;
              const IconComp = ICON_MAP[ts.icon] || Target;
              const colorStyle = COLOR_MAP[ts.color] || COLOR_MAP.indigo;

              return (
                <div
                  key={ts.id}
                  onClick={() => {
                    setTeamspace(ts);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors select-none group",
                    isSelected
                      ? "bg-white/15 text-white font-semibold"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border",
                        colorStyle.bg,
                        colorStyle.text,
                        colorStyle.border
                      )}
                    >
                      <IconComp size={13} strokeWidth={2.2} />
                    </div>
                    <div className="truncate">
                      <div className="truncate flex items-center gap-1.5">
                        <span className="text-white">{ts.name}</span>
                        {ts.is_default && (
                          <span className="text-[9px] font-normal px-1 rounded bg-white/10 text-white/60 border border-white/10">
                            Default
                          </span>
                        )}
                      </div>
                      {ts.description && (
                        <p className="text-[10px] text-white/40 truncate font-normal">
                          {ts.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-mono text-white/40">
                      {ts.member_count || 1}p
                    </span>
                    {isSelected && (
                      <Check
                        size={13}
                        strokeWidth={2.5}
                        className="text-indigo-400"
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Global / Aggregated View Option */}
            <div
              onClick={() => {
                setTeamspace(null);
                setIsOpen(false);
              }}
              className={cn(
                "flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors select-none mt-1 border-t border-white/10 pt-1.5",
                isGlobalView
                  ? "bg-white/15 text-white font-semibold"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-6 h-6 rounded-lg bg-white/10 text-white/80 border border-white/10 flex items-center justify-center shrink-0">
                  <Globe size={13} strokeWidth={2.2} />
                </div>
                <div>
                  <div className="text-white font-medium">All Teamspaces (Global View)</div>
                  <div className="text-[10px] text-white/40 font-normal">
                    Aggregate cross-team pipelines & records
                  </div>
                </div>
              </div>
              {isGlobalView && (
                <Check
                  size={13}
                  strokeWidth={2.5}
                  className="text-indigo-400 shrink-0"
                />
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-1 px-1">
            <button
              type="button"
              onClick={() => {
                setIsCreateModalOpen(true);
                setIsOpen(false);
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors cursor-pointer"
            >
              <Plus size={13} />
              <span>New Teamspace</span>
            </button>

            <Link
              href={manageHref}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Settings size={12} />
              <span>Manage</span>
            </Link>
          </div>
        </div>
      )}

      {/* Create Teamspace Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[var(--surface-default)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl max-w-md w-full overflow-hidden flex flex-col">
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                    Create CRM Teamspace
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Partition data, leads, and pipeline for your team
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">
                  Teamspace Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise Sales, APAC Growth, Channel Direct"
                  value={newTsName}
                  onChange={(e) => setNewTsName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief summary of this team's sales scope or region..."
                  value={newTsDescription}
                  onChange={(e) => setNewTsDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              {/* Color Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] mb-1.5">
                  Theme Color
                </label>
                <div className="flex items-center gap-2.5">
                  {Object.keys(COLOR_MAP).map((colorKey) => {
                    const c = COLOR_MAP[colorKey];
                    const isSelected = newTsColor === colorKey;
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => setNewTsColor(colorKey)}
                        className={cn(
                          "w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-all border",
                          c.bg,
                          c.border,
                          isSelected && "ring-2 ring-indigo-500 ring-offset-2 scale-110"
                        )}
                      >
                        <div className={cn("w-3 h-3 rounded-full", c.badge)} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Icon Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] mb-1.5">
                  Teamspace Icon
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {Object.keys(ICON_MAP).map((iconKey) => {
                    const IconC = ICON_MAP[iconKey];
                    const isSelected = newTsIcon === iconKey;
                    return (
                      <button
                        key={iconKey}
                        type="button"
                        onClick={() => setNewTsIcon(iconKey)}
                        className={cn(
                          "h-8 rounded-lg flex items-center justify-center gap-1 text-xs border cursor-pointer transition-all",
                          isSelected
                            ? "bg-indigo-500/10 border-indigo-500 text-indigo-600 dark:text-indigo-400 font-medium"
                            : "bg-[var(--canvas-subtle)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                        )}
                      >
                        <IconC size={14} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting || !newTsName.trim()}>
                  {isSubmitting ? "Creating..." : "Create Teamspace"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
