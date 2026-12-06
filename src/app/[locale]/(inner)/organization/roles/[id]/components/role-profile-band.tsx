"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import toAppRelativePath from "@/lib/helpers/to-app-relative-path";
import { PERMISSION_VALUES, PERMISSIONS } from "@/lib/constants/enums/permissions";
import { type RoleWithCreatorWithPermissions } from "@/types/roles";
import { CreatorLink } from "@/components/ui/entity-details";
import PermissionGuard from "@/components/guards/permission";
import { Badge, Button } from "@mantine/core";
import { Building2, ChevronDown, Home, KeyRound, Trash2, Users } from "lucide-react";
import { findSidebarPageByHref } from "./find-sidebar-page";

export default function RoleProfileBand({
  role,
  departmentName,
  canReadUsers,
  onPermissionsClick,
  onUsersClick,
  onDeleteClick,
}: {
  role: RoleWithCreatorWithPermissions;
  departmentName: string | null;
  canReadUsers: boolean;
  onPermissionsClick: () => void;
  onUsersClick: () => void;
  onDeleteClick: () => void;
}) {
  const { locale, translate } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const [dangerZoneOpen, setDangerZoneOpen] = useState(false);

  const homePage = useMemo(() => findSidebarPageByHref(role.homeUrl), [role.homeUrl]);
  const rawHomePath =
    role.homeUrl && (toAppRelativePath(role.homeUrl) || (role.homeUrl.startsWith("/") ? role.homeUrl : `/${role.homeUrl}`));

  const permissionCount = role.permissions?.length ?? 0;
  const assignedUserCount = role.assignedUserCount ?? 0;
  const hasAssignedUsers = assignedUserCount > 0;

  const discountLabel = role.maxDiscountPct != null ? `${role.maxDiscountPct}%` : translate("No limit", "بدون حد");

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-gray-200/80 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="light" color="haze" radius="md" leftSection={<Building2 size={12} />} className="normal-case">
          {departmentName || translate("No department", "بدون قسم")}
        </Badge>
        <Badge variant="light" color="teal" radius="md" className="normal-case">
          {translate("Max discount", "أقصى خصم")}: {discountLabel}
        </Badge>
      </div>

      {rawHomePath ? (
        <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
          <span className="shrink-0 text-xs text-gray-500">{translate("Home page", "الصفحة الرئيسية")}</span>
          {homePage ? (
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
              <Link
                href={getLocalizedHref(homePage.href)}
                className="text-haze-700 inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              >
                <Home size={14} className="shrink-0" />
                {translate(homePage.label.en, homePage.label.ar)}
              </Link>
              <span className="font-mono text-xs text-gray-400" dir="ltr">
                {rawHomePath}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-mono text-sm text-gray-700" dir="ltr">
              <Home size={14} className="text-haze-600 shrink-0" />
              {rawHomePath}
            </span>
          )}
        </div>
      ) : null}

      {(role.createdBy || role.createdAt) && (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-gray-500">
          {role.createdBy ? (
            <>
              <span>{translate("Created by", "أنشئ بواسطة")}</span>
              <CreatorLink creator={role.createdBy} />
            </>
          ) : null}
          {role.createdBy && role.createdAt ? <span aria-hidden>·</span> : null}
          {role.createdAt ? <span>{formatDateAndTime(role.createdAt, locale)}</span> : null}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <CountChip
          icon={<KeyRound size={14} />}
          label={translate(
            `${permissionCount} of ${PERMISSION_VALUES.length} permissions`,
            `${permissionCount} من ${PERMISSION_VALUES.length} صلاحيات`,
          )}
          onClick={onPermissionsClick}
        />
        {canReadUsers ? (
          <CountChip
            icon={<Users size={14} />}
            label={
              assignedUserCount === 1
                ? translate("1 user", "مستخدم واحد")
                : translate(`${assignedUserCount} users`, `${assignedUserCount} مستخدمون`)
            }
            onClick={onUsersClick}
          />
        ) : null}
      </div>

      <PermissionGuard permission={PERMISSIONS.DELETE_ROLE}>
        <div className="border-t border-gray-100 pt-3">
          <button
            type="button"
            onClick={() => setDangerZoneOpen((open) => !open)}
            aria-expanded={dangerZoneOpen}
            className="flex min-h-10 items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-700"
          >
            <ChevronDown
              size={16}
              className={`transition-transform ${dangerZoneOpen ? "rotate-0" : "-rotate-90 rtl:rotate-90"}`}
              aria-hidden
            />
            {translate("Advanced", "خيارات متقدمة")}
          </button>

          {dangerZoneOpen && (
            <div className="border-clay-50 bg-clay-50/40 mt-2.5 rounded-xl border p-4">
              <h3 className="text-clay-700 text-sm font-semibold">{translate("Delete role", "حذف الدور")}</h3>
              <p className="text-clay-600/80 mt-1.5 text-sm">
                {translate(
                  "Permanently delete this role. Only allowed when no users are assigned to it.",
                  "حذف هذا الدور نهائيًا. يُسمح بذلك فقط عندما لا يكون أي مستخدم معيّنًا إليه.",
                )}
              </p>
              {hasAssignedUsers ? (
                <p className="text-clay-700 mt-2 text-sm">
                  {assignedUserCount === 1
                    ? translate(
                        "1 user is assigned to this role, including deleted accounts. Reassign them first.",
                        "مستخدم واحد معيّن لهذا الدور، بما في ذلك الحسابات المحذوفة. أعد تعيينه أولاً.",
                      )
                    : translate(
                        `${assignedUserCount} users are assigned to this role, including deleted accounts. Reassign them first.`,
                        `${assignedUserCount} مستخدمون معيّنون لهذا الدور، بما في ذلك الحسابات المحذوفة. أعد تعيينهم أولاً.`,
                      )}{" "}
                  <button type="button" className="font-medium underline" onClick={onUsersClick}>
                    {translate("View users", "عرض المستخدمين")}
                  </button>
                </p>
              ) : null}
              <Button
                mt="md"
                color="clay"
                variant="light"
                radius="md"
                leftSection={<Trash2 size={15} />}
                disabled={hasAssignedUsers}
                onClick={onDeleteClick}
              >
                {translate("Delete this role", "حذف هذا الدور")}
              </Button>
            </div>
          )}
        </div>
      </PermissionGuard>
    </section>
  );
}

function CountChip({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-visible:outline-haze-600 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span className="text-haze-600">{icon}</span>
      {label}
    </button>
  );
}
