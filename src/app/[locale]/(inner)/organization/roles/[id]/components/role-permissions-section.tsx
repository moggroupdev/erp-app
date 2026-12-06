"use client";

import { useEffect, useMemo, useState } from "react";
import { useMediaQuery } from "@mantine/hooks";
import { useI18n } from "@/lib/i18n/hooks";
import {
  getPermissionLabel,
  PERMISSION_DOMAIN_GROUPS,
  PERMISSION_LABELS,
  PERMISSION_VALUES,
  type Permission,
} from "@/lib/constants/enums/permissions";
import { SegmentedControl, TextInput } from "@mantine/core";
import { Check, ChevronDown, KeyRound, Search, X } from "lucide-react";

type ViewMode = "granted" | "all";

type PermissionRow = {
  permission: string;
  granted: boolean;
};

type ResourceView = {
  key: string;
  label: { en: string; ar: string };
  permissions: PermissionRow[];
  grantedCount: number;
  totalCount: number;
};

type DomainView = {
  domain: string;
  label: { en: string; ar: string };
  resources: ResourceView[];
  grantedCount: number;
  totalCount: number;
};

export default function RolePermissionsSection({
  permissions,
  sectionId = "role-permissions",
}: {
  permissions: Permission[];
  sectionId?: string;
}) {
  const { locale, translate } = useI18n();
  const isMdUp = useMediaQuery("(min-width: 768px)", true, { getInitialValueInEffect: false });
  const [viewMode, setViewMode] = useState<ViewMode>("granted");
  const [search, setSearch] = useState("");
  const [expandedDomains, setExpandedDomains] = useState<Set<string>>(() => new Set());
  const [hasInitializedExpand, setHasInitializedExpand] = useState(false);

  const permissionSet = useMemo(() => new Set<string>(permissions), [permissions]);
  const normalizedSearch = search.trim().toLowerCase();
  const isSearching = normalizedSearch.length > 0;

  useEffect(() => {
    if (hasInitializedExpand || isMdUp === undefined) return;
    if (isMdUp) {
      setExpandedDomains(new Set(PERMISSION_DOMAIN_GROUPS.map((group) => group.domain)));
    } else {
      setExpandedDomains(new Set());
    }
    setHasInitializedExpand(true);
  }, [hasInitializedExpand, isMdUp]);

  const domainViews = useMemo(() => {
    const groups: DomainView[] = PERMISSION_DOMAIN_GROUPS.map((group) => {
      const resources = group.resources
        .map((resource) => {
          const rows = resource.permissions
            .map((permission) => ({
              permission,
              granted: permissionSet.has(permission),
            }))
            .filter((row) => {
              if (viewMode === "granted" && !row.granted) return false;
              if (!isSearching) return true;
              const labels = PERMISSION_LABELS[row.permission as Permission]?.label;
              const en = labels?.en?.toLowerCase() ?? "";
              const ar = labels?.ar?.toLowerCase() ?? "";
              return (
                row.permission.toLowerCase().includes(normalizedSearch) ||
                en.includes(normalizedSearch) ||
                ar.includes(normalizedSearch)
              );
            });

          if (rows.length === 0) return null;

          return {
            key: resource.key,
            label: resource.label,
            permissions: rows,
            grantedCount: resource.permissions.filter((permission) => permissionSet.has(permission)).length,
            totalCount: resource.permissions.length,
          };
        })
        .filter(Boolean) as ResourceView[];

      if (resources.length === 0) return null;

      return {
        domain: group.domain,
        label: group.label,
        resources,
        grantedCount: group.permissions.filter((permission) => permissionSet.has(permission)).length,
        totalCount: group.permissions.length,
      };
    }).filter(Boolean) as DomainView[];

    const known = new Set<string>(PERMISSION_DOMAIN_GROUPS.flatMap((group) => group.permissions));
    const unmatched = permissions.filter((permission) => !known.has(permission));
    const unmatchedRows = unmatched
      .map((permission) => ({ permission, granted: true }))
      .filter((row) => {
        if (!isSearching) return true;
        return row.permission.toLowerCase().includes(normalizedSearch);
      })
      .sort((a, b) => a.permission.localeCompare(b.permission));

    if (unmatchedRows.length > 0) {
      groups.push({
        domain: "other",
        label: { en: "Other", ar: "أخرى" },
        resources: [
          {
            key: "other",
            label: { en: "Uncategorized", ar: "غير مصنفة" },
            permissions: unmatchedRows,
            grantedCount: unmatchedRows.length,
            totalCount: unmatchedRows.length,
          },
        ],
        grantedCount: unmatchedRows.length,
        totalCount: unmatchedRows.length,
      });
    }

    return groups;
  }, [isSearching, normalizedSearch, permissionSet, permissions, viewMode]);

  useEffect(() => {
    if (!isSearching) return;
    setExpandedDomains(new Set(domainViews.map((group) => group.domain)));
  }, [domainViews, isSearching]);

  function toggleDomain(domain: string) {
    setExpandedDomains((prev) => {
      const next = new Set(prev);
      if (next.has(domain)) next.delete(domain);
      else next.add(domain);
      return next;
    });
  }

  function expandAll() {
    setExpandedDomains(new Set(domainViews.map((group) => group.domain)));
  }

  function collapseAll() {
    setExpandedDomains(new Set());
  }

  const allExpanded =
    domainViews.length > 0 && domainViews.every((group) => expandedDomains.has(group.domain) || isSearching);

  return (
    <section id={sectionId} className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="border-haze-100 bg-haze-50 text-haze-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
            <KeyRound size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">{translate("Permissions", "الصلاحيات")}</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              {translate(
                "Access rights for this role, grouped by domain and resource.",
                "صلاحيات هذا الدور، مجمّعة حسب المجال والموارد.",
              )}
            </p>
          </div>
        </div>
        <span className="bg-haze-50 text-haze-700 rounded-full px-2.5 py-1 text-xs font-medium">
          {translate(
            `${permissions.length} of ${PERMISSION_VALUES.length}`,
            `${permissions.length} من ${PERMISSION_VALUES.length}`,
          )}
        </span>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <SegmentedControl
          value={viewMode}
          onChange={(value) => setViewMode(value as ViewMode)}
          data={[
            { label: translate("Granted only", "الممنوحة فقط"), value: "granted" },
            { label: translate("All", "الكل"), value: "all" },
          ]}
          radius="md"
          color="haze"
        />
        {domainViews.length > 0 && (
          <button
            type="button"
            className="text-haze-700 self-start text-sm font-medium hover:underline sm:self-auto"
            onClick={allExpanded ? collapseAll : expandAll}
          >
            {allExpanded ? translate("Collapse all", "طي الكل") : translate("Expand all", "توسيع الكل")}
          </button>
        )}
      </div>

      <TextInput
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        label={translate("Search permissions", "بحث في الصلاحيات")}
        placeholder={translate("Search by name or value...", "ابحث بالاسم أو القيمة...")}
        leftSection={<Search size={16} />}
        radius="md"
      />

      {domainViews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-4 py-8 text-center">
          <p className="text-sm text-gray-500">
            {isSearching
              ? translate("No permissions match your search.", "لا توجد صلاحيات مطابقة لبحثك.")
              : translate("No permissions assigned", "لا توجد صلاحيات معيّنة")}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {domainViews.map((group) => {
            const isExpanded = isSearching || expandedDomains.has(group.domain);
            const domainLabel = translate(group.label.en, group.label.ar);

            return (
              <div key={group.domain} className="flex flex-col gap-3 rounded-xl border border-gray-100/50 bg-gray-50/60 p-4">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 border-b border-dashed border-gray-200 pb-2 text-start"
                  aria-expanded={isExpanded}
                  onClick={() => toggleDomain(group.domain)}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="bg-haze-600 h-4 w-1 shrink-0 rounded-full" aria-hidden />
                    <h3 className="truncate text-sm font-semibold text-gray-800">{domainLabel}</h3>
                    <span className="bg-haze-100 text-haze-700 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium">
                      {group.grantedCount}/{group.totalCount}
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 text-gray-500 transition-transform ${
                      isExpanded ? "rotate-0" : "-rotate-90 rtl:rotate-90"
                    }`}
                    aria-hidden
                  />
                </button>

                {isExpanded && (
                  <div className="flex flex-col gap-3">
                    {group.resources.map((resource) => (
                      <div key={resource.key} className="flex flex-col gap-2">
                        <p className="text-xs font-semibold tracking-wide text-gray-600 uppercase">
                          {translate(resource.label.en, resource.label.ar)}
                        </p>
                        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                          {resource.permissions.map((row) => {
                            const label =
                              (PERMISSION_LABELS[row.permission as Permission]
                                ? getPermissionLabel(row.permission as Permission, locale)
                                : row.permission) || row.permission;

                            return (
                              <li
                                key={row.permission}
                                className={`flex items-start gap-2 rounded-lg px-2.5 py-2 text-sm ${
                                  row.granted ? "bg-white text-gray-800" : "bg-transparent text-gray-400"
                                }`}
                              >
                                {row.granted ? (
                                  <Check size={16} className="mt-0.5 shrink-0 text-teal-600" aria-hidden />
                                ) : (
                                  <>
                                    <X size={16} className="mt-0.5 shrink-0 text-gray-400" aria-hidden />
                                    <span className="sr-only">{translate("Not granted", "غير ممنوحة")}</span>
                                  </>
                                )}
                                <span className="min-w-0 leading-5">{label}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
