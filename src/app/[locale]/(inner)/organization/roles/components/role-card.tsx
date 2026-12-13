"use client";

import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { type Role } from "@/types/roles";
import { Badge, Tooltip } from "@mantine/core";
import { Building2, Shield } from "lucide-react";

export default function RoleCard({ role, departmentName }: { role: Role; departmentName?: string | null }) {
  const { translate } = useI18n();

  return (
    <ProtectedLink
      permission={PERMISSIONS.READ_ROLES}
      href={`/organization/roles/${role.id}`}
      className="flex h-full flex-col gap-3 rounded-3xl border border-gray-200 bg-white p-4 transition-colors hover:bg-gray-50 sm:gap-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="border-haze-100 text-haze-600 bg-haze-50 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border sm:h-12 sm:w-12">
          <Shield className="size-5 sm:size-[22px]" />
        </div>

        <div className="min-w-0 flex-1">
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
  );
}
