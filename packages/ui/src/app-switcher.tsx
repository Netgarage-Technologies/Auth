"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Grid,
  Sliders,
  Users,
  Briefcase,
  Layers,
  FileText,
  Workflow,
  Shield,
  CreditCard,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Globe,
  Mail,
} from "lucide-react";
import { cn, resolveAppUrl } from "./utils";
import { isReleaseAppAvailable } from "./release";

export interface SuiteApp {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: React.ElementType;
  color: string;
  url: string;
  isExternal?: boolean;
  status?: "active" | "coming-soon";
}

export const SUITE_APPS: SuiteApp[] = [
  {
    id: "launcher",
    name: "App Launcher",
    category: "Core Portal",
    description: "Suite home & quick workspace launchpad",
    icon: Grid,
    color: "from-blue-600 to-indigo-600",
    url: "http://localhost:3000",
    status: "active",
  },
  {
    id: "settings",
    name: "Admin Settings",
    category: "Governance",
    description: "Organization, Users, Roles, Billing & Audit",
    icon: Sliders,
    color: "from-purple-600 to-indigo-600",
    url: "http://localhost:3001",
    status: "active",
  },
  {
    id: "crm",
    name: "CRM & Sales",
    category: "Customer Hub",
    description: "Pipelines, Deals, Leads & Customer 360",
    icon: Briefcase,
    color: "from-emerald-600 to-teal-600",
    url: "http://localhost:3002",
    status: "coming-soon",
  },
  {
    id: "hrms",
    name: "HRMS & People",
    category: "Workforce",
    description: "Employees, Attendance, Payroll & Leaves",
    icon: Users,
    color: "from-amber-600 to-orange-600",
    url: "http://localhost:3003",
    status: "coming-soon",
  },
  {
    id: "inventory",
    name: "Inventory & ERP",
    category: "Supply Chain",
    description: "Stock, Warehouses, Suppliers & Orders",
    icon: Layers,
    color: "from-sky-600 to-blue-600",
    url: "http://localhost:3004",
    status: "active",
  },
  {
    id: "workflows",
    name: "Automations",
    category: "Engine",
    description: "Visual logic & event triggers",
    icon: Workflow,
    color: "from-pink-600 to-rose-600",
    url: "http://localhost:3001/workflows",
    status: "active",
  },
  {
    id: "builder",
    name: "Website Builder",
    category: "Web & CMS",
    description: "Drag-and-drop sites, landing pages & lead capture",
    icon: Globe,
    color: "from-blue-500 to-cyan-600",
    url: "http://localhost:3007",
    status: "active",
  },
  {
    id: "mail",
    name: "Mail & Inbox",
    category: "Communication",
    description: "Enterprise Email, Shared Inboxes & Custom Domains",
    icon: Mail,
    color: "from-violet-600 to-indigo-600",
    url: "http://localhost:3006",
    status: "active",
  },
];

export interface AppSwitcherProps {
  currentAppId?: string;
  side?: "top" | "bottom";
  align?: "left" | "right";
  className?: string;
}

export function AppSwitcher({
  currentAppId = "launcher",
  side = "top",
  align = "left",
  className,
}: AppSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={cn("relative inline-block text-left", className)} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        title="NetGarage App Switcher"
        className={cn(
          "w-8 h-8 flex items-center justify-center rounded-xl transition-all duration-150 cursor-pointer select-none",
          isOpen
            ? "bg-white/20 text-white ring-1 ring-white/30 shadow-sm"
            : "hover:bg-white/10 text-white/70 hover:text-white"
        )}
      >
        {/* 9-dot grid icon */}
        <div className="grid grid-cols-3 gap-[2.5px] p-1">
          {[...Array(9)].map((_, i) => (
            <div
              key={i}
              className={cn(
                "w-1 h-1 rounded-full transition-colors",
                isOpen ? "bg-white" : "bg-current"
              )}
            />
          ))}
        </div>
      </button>

      {isOpen && (
        <div
          className={cn(
            "absolute w-80 sm:w-96 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-xl)] p-4 z-50 animate-in fade-in-50 zoom-in-95 duration-150 backdrop-blur-xl text-[var(--ink-primary)] max-h-[calc(100vh-6rem)] overflow-y-auto",
            side === "top" ? "bottom-full mb-2" : "top-full mt-2",
            align === "left" ? "left-0" : "right-0",
            side === "top"
              ? align === "left" ? "origin-bottom-left" : "origin-bottom-right"
              : align === "left" ? "origin-top-left" : "origin-top-right"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                <Grid size={12} />
              </div>
              <span className="text-xs font-semibold text-[var(--ink-primary)]">NetGarage Suite</span>
            </div>
            <span className="text-[10px] font-mono text-[var(--ink-tertiary)]">All Applications</span>
          </div>

          {/* App Grid */}
          <div className="grid grid-cols-2 gap-2">
            {SUITE_APPS.filter((app) => isReleaseAppAvailable(app.id)).map((app) => {
              const Icon = app.icon;
              const isCurrent = app.id === currentAppId;

              return (
                <a
                  key={app.id}
                  href={resolveAppUrl(app.url)}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex flex-col p-2.5 rounded-xl border transition-all duration-150 group text-left relative",
                    isCurrent
                      ? "bg-[var(--canvas-subtle)] border-[var(--interactive-primary)]/40 shadow-[var(--shadow-xs)]"
                      : "border-transparent hover:bg-[var(--canvas-subtle)] hover:border-[var(--border-subtle)]"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center text-white shrink-0 shadow-sm",
                        app.color
                      )}
                    >
                      <Icon size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--ink-primary)] truncate group-hover:text-[var(--interactive-primary)] transition-colors">
                          {app.name}
                        </span>
                        {isCurrent && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-[var(--ink-secondary)] truncate">
                        {app.category}
                      </p>
                    </div>
                  </div>

                  {app.status === "coming-soon" && (
                    <span className="absolute top-1.5 right-1.5 text-[9px] px-1 py-0.2 rounded bg-amber-500/10 text-amber-400 font-mono">
                      Soon
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
