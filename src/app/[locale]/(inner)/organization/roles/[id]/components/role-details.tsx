import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/hooks";
import useDepartments from "@/hooks/reference/use-departments";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { getPermissionLabel, PERMISSION_DOMAIN_GROUPS, type Permission } from "@/lib/constants/enums/permissions";
import { type RoleWithCreatorWithPermissions } from "@/types/roles";
import { Badge, Divider } from "@mantine/core";
import { CreatorLink, DetailsTable, EmptyValue, type DetailRow } from "@/components/ui/entity-details";
import { Building2, Home, KeyRound, Percent, Shield } from "lucide-react";

type PermissionResourceGroup = {
  key: string;
  label: { en: string; ar: string };
  permissions: Permission[];
};

type PermissionDomainView = {
  domain: string;
  label: { en: string; ar: string };
  resources: PermissionResourceGroup[];
};

export default function RoleDetails({ role }: { role: RoleWithCreatorWithPermissions }) {
  const { locale, translate } = useI18n();
  const { helpers: departmentHelpers } = useDepartments();

  const departmentName = useMemo(() => {
    const department = departmentHelpers.getDepartmentById(role.departmentId);
    return department ? translate(department.nameEn, department.nameAr) : null;
  }, [departmentHelpers, role.departmentId, translate]);

  const permissions = role.permissions ?? [];
  const permissionSet = useMemo(() => new Set<string>(permissions), [permissions]);

  const permissionGroups = useMemo(() => {
    const grouped: PermissionDomainView[] = PERMISSION_DOMAIN_GROUPS.map((group) => {
      const resources = group.resources
        .map((resource) => ({
          key: resource.key,
          label: resource.label,
          permissions: resource.permissions.filter((permission) => permissionSet.has(permission)),
        }))
        .filter((resource) => resource.permissions.length > 0);

      return {
        domain: group.domain,
        label: group.label,
        resources,
      };
    }).filter((group) => group.resources.length > 0);

    const known = new Set<string>(PERMISSION_DOMAIN_GROUPS.flatMap((group) => group.permissions));
    const unmatched = permissions.filter((permission) => !known.has(permission));
    if (unmatched.length > 0) {
      grouped.push({
        domain: "other",
        label: { en: "Other", ar: "أخرى" },
        resources: [
          {
            key: "other",
            label: { en: "Uncategorized", ar: "غير مصنفة" },
            permissions: unmatched.sort((a, b) => a.localeCompare(b)),
          },
        ],
      });
    }

    return grouped;
  }, [permissionSet, permissions]);

  const rows: DetailRow[] = [
    { key: translate("Role Name", "اسم الدور"), value: role.name },
    {
      key: translate("Description", "الوصف"),
      value: role.description ? <span className="font-normal whitespace-pre-wrap">{role.description}</span> : <EmptyValue />,
    },
    {
      key: translate("Max Discount", "أقصى خصم"),
      value:
        role.maxDiscountPct != null ? (
          <span className="inline-flex items-center gap-1">
            <Percent size={14} className="text-teal-600" />
            {role.maxDiscountPct}
          </span>
        ) : (
          <EmptyValue />
        ),
    },
    {
      key: translate("Department", "القسم"),
      value: departmentName ? (
        <span className="inline-flex items-center gap-1.5">
          <Building2 size={14} className="text-haze-600" />
          {departmentName}
        </span>
      ) : (
        <EmptyValue />
      ),
    },
    {
      key: translate("Home Page", "الصفحة الرئيسية"),
      value: role.homeUrl ? (
        <span className="inline-flex items-center gap-1.5 font-mono">
          <Home size={14} className="text-haze-600" />
          {role.homeUrl}
        </span>
      ) : (
        <EmptyValue />
      ),
    },
    {
      key: translate("Created By", "أنشئ بواسطة"),
      value: <CreatorLink creator={role.createdBy} />,
    },
    {
      key: translate("Created At", "تاريخ الإنشاء"),
      value: formatDateAndTime(role.createdAt, locale),
    },
  ];

  return (
    <section className="flex flex-col gap-4">
      <Divider variant="dashed" />

      <header className="flex flex-col gap-4 rounded-2xl bg-gray-50 p-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="border-haze-100 text-haze-600 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border bg-white">
            <Shield size={24} />
          </div>
          <div className="flex flex-col gap-1">
            <h2>{role.name}</h2>
            {role.description && <p className="max-w-2xl text-sm text-gray-500">{role.description}</p>}
          </div>
        </div>
      </header>

      <Divider variant="dashed" />

      <DetailsTable rows={rows} />

      <section className="mt-4 flex flex-col gap-4 bg-white">
        <div className="flex items-start gap-3">
          <div className="border-haze-100 bg-haze-50 text-haze-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
            <KeyRound size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-semibold text-gray-900">{translate("Permissions", "الصلاحيات")}</h4>
              <span className="bg-haze-50 text-haze-700 rounded-full px-2.5 py-1 text-xs font-medium">
                {translate(`${permissions.length} selected`, `${permissions.length} محددة`)}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-gray-500">
              {translate(
                "Access rights for this role, grouped by domain and resource.",
                "صلاحيات هذا الدور، مجمّعة حسب المجال والموارد.",
              )}
            </p>
          </div>
        </div>

        {permissionGroups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-4 py-8 text-center">
            <p className="text-sm text-gray-500">{translate("No permissions assigned", "لا توجد صلاحيات معيّنة")}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {permissionGroups.map((group) => (
              <div key={group.domain} className="flex flex-col gap-3 rounded-xl border border-gray-100/50 bg-gray-50/60 p-4">
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-gray-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="bg-haze-600 h-4 w-1 rounded-full" aria-hidden />
                    <h5 className="text-sm font-semibold text-gray-800">{translate(group.label.en, group.label.ar)}</h5>
                  </div>
                  <span className="bg-haze-100 text-haze-700 rounded-full px-2 py-0.5 text-[11px] font-medium">
                    {group.resources.reduce((total, resource) => total + resource.permissions.length, 0)}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {group.resources.map((resource) => (
                    <div key={resource.key} className="flex flex-col gap-2">
                      <p className="text-xs font-semibold tracking-wide text-gray-600 uppercase">
                        {translate(resource.label.en, resource.label.ar)}
                      </p>
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {resource.permissions.map((permission) => (
                          <Badge
                            key={permission}
                            variant="light"
                            color="haze"
                            radius="md"
                            className="normal-case max-sm:[--badge-fz:var(--badge-fz-xs)]! max-sm:[--badge-height:var(--badge-height-xs)]! max-sm:[--badge-padding-x:var(--badge-padding-x-xs)]!"
                          >
                            {getPermissionLabel(permission, locale)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
