"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Search,
  Bell,
  Sparkles,
  Command,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  Shield,
  LogOut,
  LogIn,
  Building2,
  Check,
  CheckCircle2,
  Sliders,
  ChevronDown,
  Copy,
  KeyRound,
  ExternalLink
} from "lucide-react";
import { Button } from "./button";
import { Modal, ModalBody, ModalFooter } from "./modal";
import { AppSwitcher } from "./app-switcher";
import { useSidebar } from "./sidebar-context";
import { Logo } from "./logo";
import { cn, resolveAppUrl } from "./utils";
import { api, type PlatformNotificationItem } from "@netgarage/api-client";
import Link from "next/link";
import { isInventoryRelease } from "./release";

export interface TopbarProps {
  currentAppId?: string;
  appName?: string;
  settingsUrl?: string;
  onProfileClick?: () => void;
  user?: {
    name?: string;
    email?: string;
    role?: string;
    avatarInitials?: string;
    tenantId?: string | null;
    zitadelOrgId?: string | null;
    isSuperAdmin?: boolean;
  } | null;
  onLogout?: () => void;
  onLogin?: () => void;
  loginUrl?: string;
  onOpenCommandPalette?: () => void;
  logo?: string | React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
}

export function Topbar({
  currentAppId = "launcher",
  logo,
  appName,
  settingsUrl,
  onProfileClick,
  user,
  onLogout,
  onLogin,
  loginUrl,
  onOpenCommandPalette,
  title,
  subtitle,
}: TopbarProps) {
  const { isCollapsed, toggleCollapse, toggleMobile, isNedOpen, toggleNed } = useSidebar();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [copiedTenant, setCopiedTenant] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<PlatformNotificationItem[]>([]);

  const hasUser = Boolean(user && (user.email || user.name));

  // Platform admin status is derived ONLY from the server-set session claim.
  // Never infer privileges from email patterns or hardcoded org IDs on the client.
  const isPlatformAdmin = Boolean(user?.isSuperAdmin);

  const isTenantAdmin = Boolean(
    user?.role?.toLowerCase() === "admin" ||
    user?.role?.toLowerCase().includes("owner") ||
    Boolean(user?.tenantId)
  );

  useEffect(() => {
    if (!hasUser) return;
    let mounted = true;
    api.getUserNotifications(user?.tenantId || undefined)
      .then((data) => {
        if (mounted && Array.isArray(data)) {
          setNotifications(data);
        }
      })
      .catch(() => {
        // Fallback gracefully if backend or network is offline
      });

    return () => {
      mounted = false;
    };
  }, [hasUser, user?.tenantId]);

  return (
    <>
      <header className="h-14 w-full flex items-center justify-between px-4 sm:px-6 bg-[var(--canvas-subtle)] z-30 shrink-0 select-none text-[var(--ink-primary)]">
      {/* Left section: Title + Subtitle / Collapse toggle */}
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={toggleMobile}
          className="md:hidden w-8 h-8 flex items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors"
        >
          <PanelLeftOpen size={16} />
        </button>

        {/* Current App Badge / Dynamic Page Header Title & Subtitle */}
        <div className="flex items-center gap-2">
          <div className="flex flex-col">
            <h1 className="text-sm sm:text-base font-bold text-[var(--ink-primary)] tracking-tight leading-none">
              {title || appName}
            </h1>
          </div>
        </div>
      </div>


      {/* Right Section: Notifications & User Profile OR Sign In Button */}
      <div className="flex items-center gap-2">
        <div className="flex-1 max-w-sm hidden md:block">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full h-10 px-3 rounded-lg bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)] flex items-center justify-between hover:border-[var(--border-tertiary)] hover:text-[var(--ink-primary)] transition-all shadow-2xs group"
          >
            <div className="flex items-center gap-2">
              <Search size={13} className="text-[var(--ink-tertiary)] group-hover:text-[var(--ink-secondary)] transition-colors" />
              <span>Type <span className="font-mono px-1 bg-[var(--border-subtle)] rounded text-[var(--ink-tertiary)]">/</span> to search</span>
            </div>
          </button>
        </div>
        {hasUser ? (
          <>
            {/* Ned AI Assistant Toggle */}
            {!isInventoryRelease && (
            <button
              type="button"
              onClick={toggleNed}
              title="Ned AI Assistant"
              className={cn(
                "w-10 h-10 flex items-center justify-center rounded-full border transition-all cursor-pointer relative",
                isNedOpen
                  ? "bg-[var(--brand-primary)] text-[var(--canvas-default)] border-[var(--brand-primary)] shadow-sm scale-102"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] border-[var(--border-subtle)]"
              )}
            >
              <Sparkles size={15} className={cn("transition-transform", isNedOpen && "animate-pulse")} />
            </button>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setProfileDropdownOpen(false);
                }}
                title="Notifications"
                className="w-10 h-10 flex items-center justify-center rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] transition-colors relative cursor-pointer"
              >
                <Bell size={15} />
                {notifications.length > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[var(--brand-primary)] ring-2 ring-[var(--canvas-default)]" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-lg)] z-50 animate-in fade-in-50 zoom-in-95 duration-150 backdrop-blur-xl overflow-hidden text-[var(--ink-primary)]">
                  <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--ink-primary)]">Broadcast Notifications</span>
                      {notifications.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--canvas-subtle)] text-[var(--ink-secondary)] border border-[var(--border-subtle)]">
                          {notifications.length}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[var(--ink-tertiary)]">Platform Updates</span>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[var(--ink-tertiary)]">
                        No active notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-3 hover:bg-[var(--canvas-subtle)] transition-colors text-left space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider",
                                n.level === "CRITICAL"
                                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                                  : n.level === "WARNING"
                                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                                    : n.level === "MAINTENANCE"
                                      ? "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300"
                                      : n.level === "UPDATE"
                                        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                              )}
                            >
                              {n.level}
                            </span>
                            <span className="text-[10px] text-[var(--ink-tertiary)]">
                              {new Date(n.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[var(--ink-primary)] leading-tight">{n.title}</p>
                          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{n.message}</p>
                          {n.action_url && (
                            <div className="pt-1">
                              <a
                                href={n.action_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center text-[11px] font-medium text-[var(--brand-primary)] hover:underline"
                              >
                                {n.action_label || "Learn more"} &rarr;
                              </a>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Avatar / Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileDropdownOpen(!profileDropdownOpen);
                  setNotificationsOpen(false);
                }}
                title={user?.name || "User profile"}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--brand-primary)] text-[var(--canvas-default)] font-bold text-[11px] border border-[var(--border-subtle)] shadow-2xs hover:scale-102 active:scale-98 transition-all cursor-pointer select-none"
              >
                {user?.avatarInitials || (user?.name ? user.name.slice(0, 2).toUpperCase() : "U")}
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-lg)] p-2 z-50 animate-in fade-in-50 zoom-in-95 duration-150 backdrop-blur-xl text-[var(--ink-primary)]">
                  <div className="px-3 py-2.5 border-b border-[var(--border-subtle)]">
                    <p className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                      {user?.name || "User"}
                    </p>
                    {user?.email && (
                      <p className="text-[11px] text-[var(--ink-secondary)] font-mono truncate">
                        {user.email}
                      </p>
                    )}
                  </div>

                  <div className="py-1 space-y-0.5">
                    {/* 1. Profile Trigger */}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        if (onProfileClick) {
                          onProfileClick();
                        } else {
                          setProfileModalOpen(true);
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--canvas-subtle)] transition-colors text-left cursor-pointer"
                    >
                      <User size={14} /> Profile
                    </button>

                    {/* 2. Platform Admin (if zitadel org id is 386230566489489411 or platform super admin) */}
                    {isPlatformAdmin && (
                      <a
                        href={resolveAppUrl("http://localhost:3005")}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[var(--ink-primary)] hover:bg-[var(--canvas-subtle)] transition-colors font-medium"
                      >
                        <Shield size={14} /> Platform Admin
                      </a>
                    )}

                    {/* 3. Settings (if logged in user is tenant admin) */}
                    {isTenantAdmin && (
                      <a
                        href={settingsUrl || (currentAppId === "crm" ? "/settings" : resolveAppUrl("http://localhost:3001"))}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--canvas-subtle)] transition-colors"
                      >
                        <Sliders size={14} /> Settings
                      </a>
                    )}
                  </div>

                  {onLogout && (
                    <div className="pt-1 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div>
            {onLogin ? (
              <button
                type="button"
                onClick={onLogin}
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--interactive-primary)] hover:bg-[var(--interactive-primary-hover)] active:bg-[var(--interactive-primary-active)] text-white text-xs font-semibold border border-white/10 shadow-sm transition-all cursor-pointer select-none"
              >
                <LogIn size={13} />
                <span>Sign In</span>
              </button>
            ) : (
              <a
                href={
                  loginUrl ||
                  (typeof window !== "undefined"
                    ? resolveAppUrl(3010, `/login?redirect_url=${encodeURIComponent(window.location.href)}`)
                    : "/login")
                }
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--interactive-primary)] hover:bg-[var(--interactive-primary-hover)] active:bg-[var(--interactive-primary-active)] text-white text-xs font-semibold border border-white/10 shadow-sm transition-all cursor-pointer select-none"
              >
                <LogIn size={13} />
                <span>Sign In</span>
              </a>
            )}
          </div>
        )}
      </div>
    </header>

    {/* Interactive In-App User Profile Modal */}
    <Modal
      isOpen={profileModalOpen}
      onClose={() => setProfileModalOpen(false)}
      size="md"
      title="User Profile & Security"
      subtitle="Active identity session and tenant permissions"
      icon={<User size={18} />}
    >
      <ModalBody className="p-5 sm:p-6 space-y-6">
        {/* User Hero Banner */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--surface-overlay)] border border-[var(--border-subtle)]">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[var(--brand-primary)] to-indigo-500 text-white font-bold text-xl flex items-center justify-center shadow-md shrink-0">
            {user?.avatarInitials || (user?.name ? user.name.slice(0, 2).toUpperCase() : "U")}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-[var(--ink-primary)] truncate">
              {user?.name || "User"}
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] font-mono truncate">
              {user?.email || "No email provided"}
            </p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[var(--brand-subtle)] text-[var(--brand-primary)] border border-[var(--brand-primary)]/20">
                {user?.role || "Member"}
              </span>
              {user?.isSuperAdmin && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                  Platform Super Admin
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-[var(--surface-default)] border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] font-mono text-[var(--ink-tertiary)] uppercase flex items-center justify-between">
              <span className="flex items-center gap-1.5"><Building2 size={12} /> Active Tenant ID</span>
              {user?.tenantId && (
                <button
                  type="button"
                  onClick={() => {
                    if (user.tenantId) {
                      navigator.clipboard.writeText(user.tenantId);
                      setCopiedTenant(true);
                      setTimeout(() => setCopiedTenant(false), 2000);
                    }
                  }}
                  className="hover:text-[var(--ink-primary)] transition-colors p-0.5"
                  title="Copy Tenant ID"
                >
                  {copiedTenant ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                </button>
              )}
            </span>
            <p className="text-xs font-mono text-[var(--ink-primary)] truncate font-semibold">
              {user?.tenantId || "Default Enterprise Tenant"}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--surface-default)] border border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] font-mono text-[var(--ink-tertiary)] uppercase flex items-center gap-1.5">
              <Shield size={12} /> Identity Provider
            </span>
            <p className="text-xs font-mono text-[var(--ink-primary)] font-semibold truncate">
              NetGarage account
            </p>
          </div>
        </div>

        {/* IAM Account Console Action Banner */}
        <div className="p-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
              <KeyRound size={14} className="text-indigo-500" />
              <span>Manage Account & Security</span>
            </div>
            <a
              href={resolveAppUrl(3001, "/security")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline"
            >
              Open security settings <ExternalLink size={12} />
            </a>
          </div>
          <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
            Reset your password, configure authenticator verification, and review active sessions.
          </p>
        </div>

        {/* Hosted Launcher Profile Page Link */}
        <div className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User size={13} className="text-[var(--ink-secondary)]" />
            <span className="text-xs text-[var(--ink-secondary)]">Launchpad Account Hub</span>
          </div>
          <a
            href={resolveAppUrl("http://localhost:3000/profile")}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-primary)] hover:underline"
          >
            Open Full Profile Page <ExternalLink size={12} />
          </a>
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        {onLogout ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => {
              setProfileModalOpen(false);
              onLogout();
            }}
            className="gap-1.5 text-xs"
          >
            <LogOut size={13} /> Sign Out
          </Button>
        ) : <div />}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setProfileModalOpen(false)}
          className="text-xs"
        >
          Close
        </Button>
      </ModalFooter>
    </Modal>
  </>
  );
}
