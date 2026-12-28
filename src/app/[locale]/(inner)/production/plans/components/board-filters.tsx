"use client";

import { Button, SegmentedControl } from "@mantine/core";
import { X } from "lucide-react";
import DatePickerInput from "@/components/ui/date-picker-input";
import type { ProductionPlanBoardFilters } from "@/lib/api/production-plans";
import {
  getProductionPlanBatchStatusFilterLabel,
  PRODUCTION_PLAN_BATCH_STATUS_FILTER_VALUES,
  type ProductionPlanBatchStatusFilter,
} from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import { useI18n } from "@/lib/i18n/hooks";

export default function BoardFilters({
  filters,
  onChange,
  onClear,
}: {
  filters: ProductionPlanBoardFilters;
  onChange: (patch: Partial<ProductionPlanBoardFilters>) => void;
  /** Omitted when the filters are already at their defaults. */
  onClear?: () => void;
}) {
  const { locale, translate } = useI18n();

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-white px-3 py-2">
      <div className="max-w-full overflow-x-auto">
        <SegmentedControl
          radius="md"
          color="haze"
          aria-label={translate("Batch status", "حالة الدفعة")}
          value={filters.status}
          onChange={(value) => onChange({ status: value as ProductionPlanBatchStatusFilter })}
          data={PRODUCTION_PLAN_BATCH_STATUS_FILTER_VALUES.map((status) => ({
            value: status,
            label: getProductionPlanBatchStatusFilterLabel(status, locale),
          }))}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
        <span>{translate("Delivery date", "تاريخ التسليم")}</span>
        <DatePickerInput
          value={filters.from}
          onChange={(from) => onChange({ from })}
          placeholder={translate("From date", "من تاريخ")}
          aria-label={translate("Delivery from", "التسليم من")}
          maxDate={filters.to ?? undefined}
          size="xs"
          className="w-36"
          clearable
        />
        <DatePickerInput
          value={filters.to}
          onChange={(to) => onChange({ to })}
          placeholder={translate("To date", "إلى تاريخ")}
          aria-label={translate("Delivery to", "التسليم إلى")}
          minDate={filters.from ?? undefined}
          size="xs"
          className="w-36"
          clearable
        />
      </div>

      {onClear ? (
        <Button variant="subtle" color="gray" size="xs" leftSection={<X size={13} />} onClick={onClear}>
          {translate("Clear filters", "مسح الفلاتر")}
        </Button>
      ) : null}
    </div>
  );
}
