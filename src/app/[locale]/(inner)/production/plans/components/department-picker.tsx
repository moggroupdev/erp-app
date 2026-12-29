"use client";

import {
  Anvil,
  ChevronRight,
  Cog,
  CookingPot,
  CornerRightDown,
  Droplets,
  Flame,
  HardHat,
  Layers,
  PaintRoller,
  Scissors,
  Snowflake,
  Sparkles,
  Stamp,
  ThermometerSnowflake,
  ThermometerSun,
  Zap,
  type LucideIcon,
} from "lucide-react";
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

const DEPARTMENT_ICONS: Record<ProductionSubDepartment, LucideIcon> = {
  cutting: Scissors,
  punch: Stamp,
  bending: CornerRightDown,
  turning: Cog,
  sheet_metal_neutral: Layers,
  sheet_metal_cold: ThermometerSnowflake,
  sheet_metal_hot: ThermometerSun,
  kitchens: CookingPot,
  electricity: Zap,
  gas: Flame,
  injection: Droplets,
  refrigeration: Snowflake,
  paints: PaintRoller,
  blacksmithing: Anvil,
  finishing: Sparkles,
  external_installations: HardHat,
};

const DEPARTMENT_GROUPS = [
  {
    kind: PRODUCTION_SUB_DEPARTMENT_KINDS.PRODUCTION,
    departments: [...PRODUCTION_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES].sort(compareProductionSubDepartments),
    iconClass: "bg-haze-50 text-haze-600",
  },
  {
    kind: PRODUCTION_SUB_DEPARTMENT_KINDS.SERVICE,
    departments: [...SERVICE_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES].sort(compareProductionSubDepartments),
    iconClass: "bg-gray-100 text-gray-600",
  },
];

export default function DepartmentPicker({ onSelect }: { onSelect: (department: ProductionSubDepartment) => void }) {
  const { locale, translate } = useI18n();

  return (
    <section className="flex flex-1 flex-col gap-6 rounded-xl bg-white p-4 sm:p-6">
      <div>
        <h2 className="text-base font-semibold text-gray-800">{translate("Select a department", "اختر القسم")}</h2>
        <p className="mt-1 text-sm text-gray-500">
          {translate("Each department has its own production plan.", "لكل قسم خطة إنتاج خاصة به.")}
        </p>
      </div>

      {DEPARTMENT_GROUPS.map(({ kind, departments, iconClass }) => (
        <div key={kind} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-gray-700">{getProductionSubDepartmentKindLabel(kind, locale)}</h3>
            <span className="h-px flex-1 bg-gray-100" aria-hidden />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {departments.map((department) => {
              const Icon = DEPARTMENT_ICONS[department];
              return (
                <button
                  key={department}
                  type="button"
                  onClick={() => onSelect(department)}
                  className="group hover:border-haze-200 hover:bg-haze-50 focus-visible:outline-haze-600 flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-3 text-start transition-colors focus-visible:outline-2"
                >
                  <span className={`flex-center size-10 shrink-0 rounded-lg ${iconClass}`} aria-hidden>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium text-gray-800">
                    {getProductionSubDepartmentLabel(department, locale)}
                  </span>
                  <ChevronRight
                    size={16}
                    className="group-hover:text-haze-600 shrink-0 text-gray-400 transition-colors rtl:rotate-180"
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
