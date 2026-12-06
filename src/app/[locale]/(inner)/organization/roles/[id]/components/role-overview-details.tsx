"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import toAppRelativePath from "@/lib/helpers/to-app-relative-path";
import { type RoleWithCreatorWithPermissions } from "@/types/roles";
import { CreatorLink, DetailsTable, type DetailRow } from "@/components/ui/entity-details";
import { Home } from "lucide-react";
import { findSidebarPageByHref } from "./find-sidebar-page";

export default function RoleOverviewDetails({ role }: { role: RoleWithCreatorWithPermissions }) {
  const { locale, translate } = useI18n();
  const getLocalizedHref = useLocaleHref();

  const homePage = useMemo(() => findSidebarPageByHref(role.homeUrl), [role.homeUrl]);
  const rawHomePath =
    role.homeUrl && (toAppRelativePath(role.homeUrl) || (role.homeUrl.startsWith("/") ? role.homeUrl : `/${role.homeUrl}`));

  const rows: DetailRow[] = [];

  if (rawHomePath) {
    rows.push({
      key: translate("Home page", "الصفحة الرئيسية"),
      value: homePage ? (
        <span className="flex min-w-0 flex-col gap-0.5">
          <Link
            href={getLocalizedHref(homePage.href)}
            className="text-haze-700 inline-flex items-center gap-1.5 hover:underline"
          >
            <Home size={14} className="shrink-0" />
            {translate(homePage.label.en, homePage.label.ar)}
          </Link>
          <span className="font-mono text-xs text-gray-400" dir="ltr">
            {rawHomePath}
          </span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 font-mono" dir="ltr">
          <Home size={14} className="text-haze-600 shrink-0" />
          {rawHomePath}
        </span>
      ),
    });
  }

  if (role.createdBy) {
    rows.push({
      key: translate("Created by", "أنشئ بواسطة"),
      value: <CreatorLink creator={role.createdBy} />,
    });
  }

  if (role.createdAt) {
    rows.push({
      key: translate("Created at", "تاريخ الإنشاء"),
      value: formatDateAndTime(role.createdAt, locale),
    });
  }

  if (rows.length === 0) return null;

  return <DetailsTable rows={rows} />;
}
