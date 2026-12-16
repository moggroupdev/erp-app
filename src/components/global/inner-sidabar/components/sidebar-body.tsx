"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useUser } from "@/contexts/user/hook";
import { getPathnameWithoutLocale } from "@/lib/i18n/utils";
import { canAccessEntry, getSidebarEntryKey, isPathActive, isSidebarGroup, sidebarConfig } from "./config";
import SidebarGroup from "./sidebar-group";
import SidebarItem from "./sidebar-item";
import SidebarUserMenu from "./sidebar-user-menu";

export default function SidebarBody({
  collapsed,
  compact = false,
  onNavigate,
}: {
  collapsed: boolean;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = getPathnameWithoutLocale(usePathname());
  const { user, isInitializing } = useUser();

  const visibleEntries = useMemo(() => {
    if (isInitializing || !user) return [];
    return sidebarConfig
      .filter((entry) => canAccessEntry(entry, user))
      .map((entry) => {
        if (!isSidebarGroup(entry)) return entry;
        return { ...entry, items: entry.items.filter((item) => canAccessEntry(item, user)) };
      });
  }, [isInitializing, user]);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setExpandedGroups((current) => {
      const next = { ...current };
      for (const entry of visibleEntries)
        if (isSidebarGroup(entry) && entry.items.some((item) => isPathActive(pathname, item.href)))
          next[getSidebarEntryKey(entry)] = true;
      return next;
    });
  }, [pathname, visibleEntries]);

  if (isInitializing) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pt-2 pb-4">
        <div className="flex flex-col gap-2">
          {visibleEntries.map((entry) => {
            if (!isSidebarGroup(entry)) {
              return (
                <SidebarItem
                  key={entry.href}
                  label={entry.label}
                  href={entry.href}
                  icon={entry.icon}
                  collapsed={collapsed}
                  compact={compact}
                  isActive={isPathActive(pathname, entry.href)}
                  onClick={onNavigate}
                />
              );
            }

            const entryKey = getSidebarEntryKey(entry);
            const isActive =
              (entry.href ? isPathActive(pathname, entry.href) : false) ||
              entry.items.some((item) => isPathActive(pathname, item.href));
            // Most specific match wins (e.g. /products/units over /products).
            const activeChild = entry.items
              .filter((item) => isPathActive(pathname, item.href))
              .sort((a, b) => b.href.length - a.href.length)[0];
            const expanded = collapsed ? false : (expandedGroups[entryKey] ?? isActive);

            return (
              <SidebarGroup
                key={entryKey}
                group={entry}
                collapsed={collapsed}
                compact={compact}
                expanded={expanded}
                isActive={isActive}
                activeChildHref={activeChild?.href}
                onToggle={() =>
                  setExpandedGroups((current) => ({ ...current, [entryKey]: !(current[entryKey] ?? isActive) }))
                }
                onLeafClick={onNavigate}
              />
            );
          })}
        </div>
      </nav>

      <SidebarUserMenu collapsed={collapsed} onNavigate={onNavigate} />
    </div>
  );
}
