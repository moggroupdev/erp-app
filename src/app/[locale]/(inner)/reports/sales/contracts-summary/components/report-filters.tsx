"use client";

import { Select } from "@mantine/core";
import DatePickerInput from "@/components/ui/date-picker-input";
import {
  SALES_CONTRACTS_SUMMARY_SORT_VALUES,
  getSalesContractsSummarySortLabel,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import { useI18n } from "@/lib/i18n/hooks";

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
  sort: SalesContractsSummarySort;
  onFromChange: (value: string | null) => void;
  onToChange: (value: string | null) => void;
  onSortChange: (value: SalesContractsSummarySort) => void;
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
              if (value && SALES_CONTRACTS_SUMMARY_SORT_VALUES.includes(value as SalesContractsSummarySort)) {
                onSortChange(value as SalesContractsSummarySort);
              }
            }}
            label={translate("Sort rankings by", "ترتيب القوائم حسب")}
            data={SALES_CONTRACTS_SUMMARY_SORT_VALUES.map((value) => ({
              value,
              label: getSalesContractsSummarySortLabel(value, translate),
            }))}
            allowDeselect={false}
            radius="md"
          />
        </div>
      </div>
    </section>
  );
}
