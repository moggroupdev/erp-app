"use client";

import { Select } from "@mantine/core";
import DatePickerInput from "@/components/ui/date-picker-input";
import { useI18n } from "@/lib/i18n/hooks";
import {
  CONTRACT_RECEPTIONS_SORT_VALUES,
  getContractReceptionsSortLabel,
  isContractReceptionsSort,
  type ContractReceptionsSort,
} from "./sort";

export default function ReportFilters({
  from,
  to,
  sort,
  onFromChange,
  onToChange,
  onSortChange,
}: {
  from: string | null;
  to: string | null;
  sort: ContractReceptionsSort;
  onFromChange: (value: string | null) => void;
  onToChange: (value: string | null) => void;
  onSortChange: (value: ContractReceptionsSort) => void;
}) {
  const { translate } = useI18n();

  return (
    <section className="rounded-3xl bg-white px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
        <div className="flex-1">
          <DatePickerInput
            value={from}
            onChange={onFromChange}
            label={translate("From", "من")}
            placeholder={translate("Select start date", "اختر تاريخ البداية")}
            clearable
            maxDate={to ?? undefined}
          />
        </div>
        <div className="flex-1">
          <DatePickerInput
            value={to}
            onChange={onToChange}
            label={translate("To", "إلى")}
            placeholder={translate("Select end date", "اختر تاريخ النهاية")}
            clearable
            minDate={from ?? undefined}
          />
        </div>
        <div className="flex-1">
          <Select
            value={sort}
            onChange={(value) => {
              if (isContractReceptionsSort(value)) onSortChange(value);
            }}
            label={translate("Sort by", "ترتيب حسب")}
            data={CONTRACT_RECEPTIONS_SORT_VALUES.map((value) => ({
              value,
              label: getContractReceptionsSortLabel(value, translate),
            }))}
            allowDeselect={false}
            radius="md"
          />
        </div>
      </div>
    </section>
  );
}
