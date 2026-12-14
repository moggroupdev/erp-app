"use client";

import { Checkbox } from "@mantine/core";
import { useI18n } from "@/lib/i18n/hooks";
import SelectProductionSubDepartment from "@/components/global/selections/enum-based/select-production-sub-department";

export type FollowUpRequestingParty = {
  forStock: boolean;
  productionSubDepartment: string | null;
};

export default function DepartmentPicker({
  value,
  onChange,
}: {
  value: FollowUpRequestingParty;
  onChange: (next: FollowUpRequestingParty) => void;
}) {
  const { translate } = useI18n();

  function setDepartment(next: React.SetStateAction<string | null>) {
    const productionSubDepartment =
      typeof next === "function" ? next(value.productionSubDepartment) : next;
    onChange({ forStock: false, productionSubDepartment });
  }

  return (
    <section className="rounded-3xl bg-white px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0 sm:max-w-xs">
          <label htmlFor="purchasing-requisition-follow-up-dept" className="text-sm font-semibold text-gray-800">
            {translate("Requesting party", "جهة الطلب")}
          </label>
          <p className="mt-1 text-xs leading-[1.75] text-gray-500">
            {translate("Required filter for this report", "فلتر مطلوب لهذا التقرير")}
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:max-w-md">
          <Checkbox
            checked={value.forStock}
            onChange={(e) => {
              const checked = e.currentTarget.checked;
              onChange({
                forStock: checked,
                productionSubDepartment: checked ? null : value.productionSubDepartment,
              });
            }}
            label={translate("Stock", "المخزون")}
            radius="md"
          />
          <SelectProductionSubDepartment
            id="purchasing-requisition-follow-up-dept"
            value={value.productionSubDepartment}
            setValue={setDepartment}
            placeholder={translate("Select a production department…", "اختر قسم إنتاج…")}
            clearable
            searchable
            disabled={value.forStock}
            nothingFoundMessage={translate("No departments found", "لا توجد أقسام")}
          />
        </div>
      </div>
    </section>
  );
}
