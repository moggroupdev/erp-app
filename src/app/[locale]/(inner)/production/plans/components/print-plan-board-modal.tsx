"use client";

import { Button } from "@mantine/core";
import { CalendarRange, Factory, ListFilter } from "lucide-react";
import Modal from "@/components/ui/modal";
import PrintDocument from "@/components/ui/print-document";
import ProductionPlanBoardPrintDocument from "@/components/documents/production/production-plan-board-print-document";
import type { PrintAppliedFilter } from "@/components/documents/components/print-applied-filters";
import type { ProductionPlanBoardFilters } from "@/lib/api/production-plans";
import { getProductionPlanBatchStatusFilterLabel } from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import {
  getProductionSubDepartmentLabel,
  type ProductionSubDepartment,
} from "@/lib/constants/enums/production-sub-departments";
import { formatDate } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoard } from "@/types/production-plan";

export default function PrintPlanBoardModal({
  opened,
  close,
  printTitle,
  department,
  filters,
  board,
}: {
  opened: boolean;
  close: () => void;
  printTitle: string;
  department: ProductionSubDepartment;
  filters: ProductionPlanBoardFilters;
  board: ProductionPlanBoard;
}) {
  const { locale, translate } = useI18n();
  const departmentLabel = getProductionSubDepartmentLabel(department, locale);

  const appliedFilters: PrintAppliedFilter[] = [
    {
      label: translate("Batch status", "حالة الدفعة"),
      value: getProductionPlanBatchStatusFilterLabel(filters.status, locale),
    },
  ];
  if (filters.from) {
    appliedFilters.push({
      label: translate("Delivery from", "التسليم من"),
      value: formatDate(filters.from, locale),
    });
  }
  if (filters.to) {
    appliedFilters.push({
      label: translate("Delivery to", "التسليم إلى"),
      value: formatDate(filters.to, locale),
    });
  }

  const filterRows = [
    {
      key: "department",
      label: translate("Department", "القسم"),
      value: departmentLabel,
      Icon: Factory,
    },
    {
      key: "status",
      label: translate("Batch status", "حالة الدفعة"),
      value: getProductionPlanBatchStatusFilterLabel(filters.status, locale),
      Icon: ListFilter,
    },
    ...(filters.from
      ? [
          {
            key: "from",
            label: translate("Delivery from", "التسليم من"),
            value: formatDate(filters.from, locale),
            Icon: CalendarRange,
          },
        ]
      : []),
    ...(filters.to
      ? [
          {
            key: "to",
            label: translate("Delivery to", "التسليم إلى"),
            value: formatDate(filters.to, locale),
            Icon: CalendarRange,
          },
        ]
      : []),
  ];

  return (
    <Modal opened={opened} onClose={close} title={translate("Print production plan", "طباعة خطة الإنتاج")}>
      <div className="flex flex-col gap-4">
        <p className="-mt-1 text-sm text-gray-500">
          {translate(
            "Print the current department board with the filters shown below.",
            "اطبع لوحة القسم الحالية بالفلاتر المعروضة أدناه.",
          )}
        </p>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-2">
            <div className="text-haze-700 flex min-w-0 items-center gap-2">
              <span className="border-haze-100 bg-haze-50 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border">
                <ListFilter size={14} />
              </span>
              <span className="text-sm font-semibold text-gray-900">
                {translate("Applied filters", "الفلاتر المطبقة")}
              </span>
            </div>
            <span className="bg-haze-50 text-haze-700 shrink-0 rounded-md px-2 py-0.5 text-xs font-medium">
              {translate(`${filterRows.length} active`, `${filterRows.length} نشط`)}
            </span>
          </div>
          <dl className="divide-y divide-gray-200">
            {filterRows.map(({ key, label, value, Icon }) => (
              <div
                key={key}
                className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] items-start gap-2 px-3 py-2 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]"
              >
                <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                  <Icon size={13} className="text-haze-600 shrink-0" aria-hidden />
                  <span className="truncate">{label}</span>
                </dt>
                <dd className="min-w-0 text-sm font-semibold wrap-break-word text-gray-900" title={value}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="flex gap-2">
          <Button variant="light" color="dark" radius="md" fullWidth onClick={close}>
            {translate("Close", "إغلاق")}
          </Button>
          <PrintDocument
            title={printTitle}
            buttonLabel={translate("Print", "طباعة")}
            paperWidth={297}
            paperHeight={210}
            renderTrigger={({ onClick, disabled, label, icon }) => (
              <Button onClick={onClick} leftSection={icon} color="haze" radius="md" fullWidth disabled={disabled}>
                {label}
              </Button>
            )}
          >
            <ProductionPlanBoardPrintDocument board={board} appliedFilters={appliedFilters} />
          </PrintDocument>
        </div>
      </div>
    </Modal>
  );
}
