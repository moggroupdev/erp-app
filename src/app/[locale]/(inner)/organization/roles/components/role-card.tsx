"use client";

import Link from "next/link";
import ProtectedLink from "@/components/ui/protected-link";
import useHasPermission from "@/hooks/use-has-permission";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import { type Role } from "@/types/roles";
import { ActionIcon, Badge, Menu, Tooltip } from "@mantine/core";
import { Building2, Copy, EllipsisVertical, Pencil, Shield } from "lucide-react";

export default function RoleCard({ role, departmentName }: { role: Role; departmentName?: string | null }) {
  const { translate } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const canUpdateRole = useHasPermission(PERMISSIONS.UPDATE_ROLE);
  const canAddRole = useHasPermission(PERMISSIONS.ADD_ROLE);
  const showMenu = canUpdateRole || canAddRole;

  return (
    <div className="group relative h-full">
      <ProtectedLink
        permission={PERMISSIONS.READ_ROLES}
        href={`/organization/roles/${role.id}`}
        className="flex h-full flex-col gap-3 rounded-3xl border border-gray-200 bg-white p-4 transition-colors hover:bg-gray-50 sm:gap-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <div className="border-haze-100 text-haze-600 bg-haze-50 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border sm:h-12 sm:w-12">
            <Shield className="size-5 sm:size-[22px]" />
          </div>

          <div className={`min-w-0 flex-1 ${showMenu ? "pe-9" : ""}`}>
            <h3 className="truncate text-base leading-6 font-semibold text-gray-800 sm:text-lg">{role.name}</h3>

            {role.description ? <p className="mt-1.5 line-clamp-2 text-sm text-gray-500">{role.description}</p> : null}

            <div className="mt-1.5">
              {departmentName ? (
                <Tooltip position="bottom" withArrow label={translate("Department", "القسم")}>
                  <Badge variant="light" color="haze" radius="md" leftSection={<Building2 size={12} />}>
                    {departmentName}
                  </Badge>
                </Tooltip>
              ) : (
                <Badge variant="light" color="gray" radius="md">
                  {translate("No department", "ليس مرتبط بأي قسم")}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </ProtectedLink>

      {showMenu && (
        <div className="absolute end-3 top-3 z-10 sm:end-4 sm:top-4">
          <Menu position="bottom-end" withinPortal offset={6}>
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                color="gray"
                size={40}
                radius="md"
                aria-label={translate("Role actions", "إجراءات الدور")}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
              >
                <EllipsisVertical size={16} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              {canUpdateRole && (
                <Menu.Item
                  component={Link}
                  href={getLocalizedHref(`/organization/roles/${role.id}/edit`)}
                  leftSection={<Pencil size={14} />}
                >
                  {translate("Edit", "تعديل")}
                </Menu.Item>
              )}
              {canAddRole && (
                <Menu.Item
                  component={Link}
                  href={getLocalizedHref(`/organization/roles/new?from=${role.id}`)}
                  leftSection={<Copy size={14} />}
                >
                  {translate("Duplicate", "نسخ")}
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        </div>
      )}
    </div>
  );
}
