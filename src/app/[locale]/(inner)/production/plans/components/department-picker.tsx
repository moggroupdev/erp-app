"use client";

import {
  compareProductionSubDepartments,
  getProductionSubDepartmentKindLabel,
  getProductionSubDepartmentLabel,
  PRODUCTION_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES,
  PRODUCTION_SUB_DEPARTMENT_KINDS,
  SERVICE_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES,
  type ProductionSubDepartment,
} from "@/lib/constants/enums/production-sub-departments";
import { useI18n } from "@/lib/i18n/hooks";

const DEPARTMENT_GROUPS = [
  {
    kind: PRODUCTION_SUB_DEPARTMENT_KINDS.PRODUCTION,
    departments: [...PRODUCTION_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES].sort(compareProductionSubDepartments),
  },
  {
    kind: PRODUCTION_SUB_DEPARTMENT_KINDS.SERVICE,
    departments: [...SERVICE_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES].sort(compareProductionSubDepartments),
  },
];

export default function DepartmentPicker({ onSelect }: { onSelect: (department: ProductionSubDepartment) => void }) {
  const { locale, translate } = useI18n();

  return (
    <section className="flex flex-col gap-5 rounded-xl bg-white p-4 sm:p-6">
      <div>
        <h2 className="text-sm font-semibold text-gray-800">{translate("Select a department", "اختر القسم")}</h2>
        <p className="mt-1 text-xs text-gray-500">
          {translate("Each department has its own production plan.", "لكل قسم خطة إنتاج خاصة به.")}
        </p>
      </div>

      {DEPARTMENT_GROUPS.map(({ kind, departments }) => (
        <div key={kind} className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-gray-500">{getProductionSubDepartmentKindLabel(kind, locale)}</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {departments.map((department) => (
              <button
                key={department}
                type="button"
                onClick={() => onSelect(department)}
                className="hover:border-haze-200 hover:bg-haze-50 focus-visible:outline-haze-600 cursor-pointer rounded-lg border border-gray-200 px-3 py-3 text-start text-sm font-medium text-gray-800 transition-colors focus-visible:outline-2"
              >
                {getProductionSubDepartmentLabel(department, locale)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
