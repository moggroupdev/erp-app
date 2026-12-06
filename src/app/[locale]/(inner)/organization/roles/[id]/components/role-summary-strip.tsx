"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/hooks";
import { PERMISSION_VALUES } from "@/lib/constants/enums/permissions";
import { Building2, KeyRound, Percent, Users } from "lucide-react";

export default function RoleSummaryStrip({
  permissionCount,
  assignedUserCount,
  maxDiscountPct,
  departmentName,
  canReadUsers,
  onPermissionsClick,
  onUsersClick,
}: {
  permissionCount: number;
  assignedUserCount: number;
  maxDiscountPct: number | null;
  departmentName: string | null;
  canReadUsers: boolean;
  onPermissionsClick?: () => void;
  onUsersClick?: () => void;
}) {
  const { translate } = useI18n();

  const tiles = [
    {
      key: "permissions",
      label: translate("Permissions", "الصلاحيات"),
      value: `${permissionCount} / ${PERMISSION_VALUES.length}`,
      icon: <KeyRound size={18} className="text-haze-600" />,
      onClick: onPermissionsClick,
    },
    canReadUsers
      ? {
          key: "users",
          label: translate("Users", "المستخدمون"),
          value: String(assignedUserCount),
          icon: <Users size={18} className="text-haze-600" />,
          onClick: onUsersClick,
        }
      : null,
    {
      key: "discount",
      label: translate("Max discount", "أقصى خصم"),
      value:
        maxDiscountPct != null
          ? `${maxDiscountPct}%`
          : translate("No limit", "بدون حد"),
      icon: <Percent size={18} className="text-teal-600" />,
    },
    {
      key: "department",
      label: translate("Department", "القسم"),
      value: departmentName || translate("None", "لا يوجد"),
      icon: <Building2 size={18} className="text-haze-600" />,
    },
  ].filter(Boolean) as {
    key: string;
    label: string;
    value: string;
    icon: ReactNode;
    onClick?: () => void;
  }[];

  return (
    <div className={`grid gap-3 ${canReadUsers ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 md:grid-cols-3"}`}>
      {tiles.map((tile) => {
        const interactive = Boolean(tile.onClick);
        const className =
          "flex items-start gap-3 rounded-2xl border border-gray-100 bg-gray-50/80 p-3.5 text-start transition-colors";

        if (interactive) {
          return (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              className={`${className} hover:bg-gray-100 focus-visible:outline-haze-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 bg-white">
                {tile.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500">{tile.label}</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-gray-900">{tile.value}</p>
              </div>
            </button>
          );
        }

        return (
          <div key={tile.key} className={className}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 bg-white">
              {tile.icon}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{tile.label}</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-gray-900">{tile.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
