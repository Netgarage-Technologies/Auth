"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
  X,
} from "lucide-react";
import { useSidebar } from "./sidebar-context";
import { AppSwitcher } from "./app-switcher";
import { Logo } from "./logo";
import { resolveAppUrl } from "./utils";

export interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export interface AppSidebarProps {
  sections: NavSection[];
  header?: {
    icon?: React.ElementType;
    title: string;
    customAction?: React.ReactNode;
  };
  backLink?: {
    href: string;
    label: string;
  };
  footer?: React.ReactNode;
  currentAppId?: string;
}

function isHrefActive(pathname: string, currentHash: string, href: string, allHrefs: string[]) {
  const [baseHref, hash] = href.split("#");
  const isBaseMatch = pathname === baseHref || (baseHref !== "/" && pathname.startsWith(baseHref + "/"));

  if (!isBaseMatch) {
    return false;
  }

  // If this href has a specific hash (e.g. #roles)
  if (hash) {
    return currentHash === `#${hash}`;
  }

  // If this href does NOT have a hash, check if sibling hrefs share the same baseHref with hashes
  const siblingHashes = allHrefs
    .filter((h) => h.startsWith(baseHref + "#"))
    .map((h) => `#${h.split("#")[1]}`);

  if (siblingHashes.length > 0) {
    // If the current hash matches one of the sibling items, this default base item should NOT be active
    if (siblingHashes.includes(currentHash)) {
      return false;
    }
    // If no specific hash is set, the default base item is active
    return !currentHash || currentHash === "#";
  }

  return true;
}

export function AppSidebar({
  sections,
  header,
  footer,
  currentAppId,
}: AppSidebarProps) {
  const pathname = usePathname();
  const [currentHash, setCurrentHash] = React.useState("");
  const { isCollapsed, isMobileOpen, toggleCollapse, closeMobile } = useSidebar();

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrentHash(window.location.hash);
      const handleHashChange = () => {
        setCurrentHash(window.location.hash);
      };
      window.addEventListener("hashchange", handleHashChange);
      return () => window.removeEventListener("hashchange", handleHashChange);
    }
  }, []);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrentHash(window.location.hash);
    }
  }, [pathname]);

  const allHrefs = React.useMemo(
    () => sections.flatMap((section) => section.items.map((item) => item.href)),
    [sections]
  );

  const HeaderIcon = header?.icon;

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 top-12 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={closeMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`group/sidebar fixed md:relative top-0 bottom-0 left-0 z-40 flex flex-col h-screen md:h-full bg-[var(--canvas-header)] border-r md:border border-white/10 text-white transition-all duration-200 ease-in-out select-none shrink-0 md:rounded-2xl md:shadow-lg ${
          isCollapsed ? "w-14" : "w-60"
        } ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        {/* Brand Logo Header */}
        <a href={resolveAppUrl("http://localhost:3000")} className="w-full shrink-0">
          <div className={`h-11 flex items-center border-b border-white/5 bg-white/[0.02] hover:bg-white/[0.05] transition-colors md:rounded-t-2xl ${
            isCollapsed ? "justify-center px-0" : "px-4 gap-2.5"
          }`}>
            <Logo size={18} fill="#ffffff" className="text-white shrink-0" />
            {!isCollapsed && (
              <span className="text-xs font-bold text-white tracking-wider uppercase font-sans">
                NetGarage
              </span>
            )}
          </div>
        </a>

        {/* Sub-Header: Header with icon transforming into collapse/expand toggle on sidebar hover */}
        <div className="h-10 flex items-center justify-between px-2.5 shrink-0">
          {!isCollapsed ? (
            <button
              type="button"
              onClick={toggleCollapse}
              className="flex items-center gap-2 px-1.5 py-1 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition-all cursor-pointer text-left select-none"
              title="Collapse sidebar"
            >
              <div className="relative w-4 h-4 flex items-center justify-center shrink-0">
                {HeaderIcon && (
                  <HeaderIcon
                    size={14}
                    className="text-white/70 transition-opacity duration-150 group-hover/sidebar:opacity-0"
                  />
                )}
                <PanelLeftClose
                  size={14}
                  className="absolute inset-0 m-auto opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100 text-white"
                />
              </div>
              {header && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/70 group-hover/sidebar:text-white font-mono transition-colors">
                  {header.title}
                </span>
              )}
            </button>
          ) : (
            <div className="w-full flex justify-center">
              <button
                type="button"
                onClick={toggleCollapse}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Expand sidebar"
              >
                <div className="relative w-4 h-4 flex items-center justify-center shrink-0">
                  {HeaderIcon ? (
                    <HeaderIcon
                      size={14}
                      className="transition-opacity duration-150 group-hover/sidebar:opacity-0"
                    />
                  ) : (
                    <span className="text-[11px] font-bold uppercase tracking-wider font-mono transition-opacity duration-150 group-hover/sidebar:opacity-0">
                      {header?.title?.[0]}
                    </span>
                  )}
                  <PanelLeftOpen
                    size={14}
                    className="absolute inset-0 m-auto opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100 text-white"
                  />
                </div>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={closeMobile}
            className="md:hidden p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10"
          >
            <X size={16} />
          </button>
        </div>

        {/* Custom Action (e.g. Teamspace Switcher) */}
        {!isCollapsed && header?.customAction && (
          <div className="px-2 pb-2 shrink-0">
            {header.customAction}
          </div>
        )}

        {/* Navigation items */}
        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          {sections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              {!isCollapsed && (
                <span className="px-2.5 text-[10px] uppercase font-mono font-semibold text-white/40 tracking-wider block mb-1">
                  {section.title}
                </span>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = isHrefActive(pathname, currentHash, item.href, allHrefs);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCollapsed ? item.title : undefined}
                    onClick={(event) => {
                      const hashPart = item.href.split("#")[1];
                      // Same-page tab links need a native hash change so the
                      // page's tab listener runs without a route remount.
                      if (item.href.split("#")[0] === pathname &&
                          (hashPart || window.location.hash) &&
                          event.button === 0 && !event.metaKey && !event.ctrlKey &&
                          !event.shiftKey && !event.altKey) {
                        event.preventDefault();
                        window.location.hash = hashPart || "";
                        window.dispatchEvent(new HashChangeEvent("hashchange"));
                      }
                      setCurrentHash(hashPart ? `#${hashPart}` : "");
                      closeMobile();
                    }}
                    className={`flex items-center rounded-xl text-xs font-medium transition-all duration-150 relative group ${isCollapsed
                      ? "justify-center w-8 h-8 mx-auto"
                      : "gap-2.5 px-2.5 py-1.5"
                      } ${isActive
                        ? "bg-white/15 text-white shadow-sm font-semibold"
                        : "text-white/70 hover:text-white hover:bg-white/10"
                      }`}
                  >
                    <Icon size={15} className="shrink-0" />
                    {!isCollapsed && (
                      <div className="flex-1 flex items-center justify-between truncate">
                        <span className="truncate">{item.title}</span>
                        {item.badge && (
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-medium ${isActive
                              ? "bg-white/25 text-white"
                              : "bg-white/10 text-white/70"
                              }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className={`p-2.5 border-t border-white/10 shrink-0 md:rounded-b-2xl ${isCollapsed ? "flex justify-center" : "flex items-center justify-between gap-2.5"}`}>
          <AppSwitcher currentAppId={currentAppId} side="top" align="left" />
          {!isCollapsed && footer && (
            <div className="flex-1 min-w-0 flex items-center justify-end">
              {footer}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
