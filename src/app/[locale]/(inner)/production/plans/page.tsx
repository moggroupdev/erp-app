"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@mantine/core";
import { Plus } from "lucide-react";
import SelectProductionSubDepartment from "@/components/global/selections/enum-based/select-production-sub-department";
import PermissionGuard from "@/components/guards/permission";
import ProductionPlanBoardPrintDocument from "@/components/documents/production/production-plan-board-print-document";
import PrintDocument from "@/components/ui/print-document";
import RefetchButton from "@/components/ui/refetch-button";
import EmptySection from "@/components/ui/sections/empty";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi, { type ProductionPlanBoardFilters } from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import {
  isValidProductionPlanBatchStatusFilter,
  PRODUCTION_PLAN_BATCH_STATUS_FILTERS,
} from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import {
  getProductionSubDepartmentLabel,
  isValidProductionSubDepartment,
} from "@/lib/constants/enums/production-sub-departments";
import { staleTimes } from "@/lib/constants/stale-times";
import { toDatePickerValue } from "@/lib/helpers/datetime-picker";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoardRow } from "@/types/production-plan";
import AddBatchModal from "./components/add-batch-modal";
import BatchItemsModal from "./components/batch-items-modal";
import BoardFilters from "./components/board-filters";
import DepartmentPicker from "./components/department-picker";
import type { PlanCellTarget } from "./components/matrix-columns";
import PlanBoardTable, { type PlanBatchField } from "./components/plan-board-table";
import UpdateCurrentActionModal from "./components/update-current-action-modal";
import UpdateDeliveryDateModal from "./components/update-delivery-date-modal";
import UpdateNotesModal from "./components/update-notes-modal";

const PAGE_TITLE = { en: "Production plans", ar: "خطط الإنتاج" };
const DEFAULT_STATUS = PRODUCTION_PLAN_BATCH_STATUS_FILTERS.OPEN;

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();

  // The department and filters live in the URL so a board view can be reloaded or shared.
  const departmentParam = searchParams.get("department");
  const department = departmentParam && isValidProductionSubDepartment(departmentParam) ? departmentParam : null;
  const statusParam = searchParams.get("status");
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");
  const filters: ProductionPlanBoardFilters = {
    status: statusParam && isValidProductionPlanBatchStatusFilter(statusParam) ? statusParam : DEFAULT_STATUS,
    from: fromParam ? toDatePickerValue(fromParam) : null,
    to: toParam ? toDatePickerValue(toParam) : null,
  };
  const hasActiveFilters = filters.status !== DEFAULT_STATUS || !!filters.from || !!filters.to;

  const [cellTarget, setCellTarget] = useState<PlanCellTarget | null>(null);
  const [addOpened, setAddOpened] = useState(false);
  const [fieldTarget, setFieldTarget] = useState<{ field: PlanBatchField; batch: ProductionPlanBoardRow } | null>(null);

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const boardQuery = useQuery({
    queryKey: queryKeys.productionPlans.board(department ?? "", filters),
    queryFn: ({ signal }) => productionPlansApi.getBoard({ privateRequest, department: department!, filters, signal }),
    enabled: !!department,
    staleTime: staleTimes.productionPlans,
  });

  const errorMessage = boardQuery.error ? getErrorMessage(locale, boardQuery.error) : "";
  const overdueCount = useMemo(() => boardQuery.data?.rows.filter((row) => row.overdue).length ?? 0, [boardQuery.data]);
  const canPrint =
    !!department && !!boardQuery.data && boardQuery.data.rows.length > 0 && !boardQuery.isFetching && !errorMessage;
  const printDate = new Date().toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", { dateStyle: "long" });
  const printTitle = department
    ? `${translate("Production plan", "خطة الإنتاج")} - ${getProductionSubDepartmentLabel(department, locale)} - ${printDate}`
    : `${translate("Production plan", "خطة الإنتاج")} - ${printDate}`;

  function updateParams(patch: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  function clearFilters() {
    updateParams({ status: null, from: null, to: null });
  }

  return (
    <div className="root-flex-1 flex h-[calc(100dvh-6rem-env(safe-area-inset-top))] min-h-0 flex-col gap-3 overflow-hidden sm:h-[calc(100dvh-7rem-env(safe-area-inset-top))] lg:h-[calc(100dvh-3rem)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold text-gray-800">{translate(PAGE_TITLE.en, PAGE_TITLE.ar)}</h1>
          {overdueCount > 0 ? (
            <p className="text-ochre-700 text-xs">
              {translate(
                `${overdueCount} overdue batches need item updates.`,
                `${overdueCount} دفعات متأخرة تحتاج تحديث البنود.`,
              )}
            </p>
          ) : null}
        </div>
        {department ? (
          <div className="flex flex-wrap items-center gap-2">
            <SelectProductionSubDepartment
              value={department}
              setValue={(next) => updateParams({ department: typeof next === "function" ? next(department) : next })}
              size="xs"
              className="w-52"
              placeholder={translate("Select department", "اختر القسم")}
              aria-label={translate("Department", "القسم")}
              nothingFoundMessage={translate("No departments found", "لا توجد أقسام")}
              allowDeselect={false}
              searchable
              clearable
            />
            <RefetchButton isFetching={boardQuery.isFetching} onRefetch={() => boardQuery.refetch()} variant="light" />
            {canPrint && boardQuery.data ? (
              <PrintDocument
                title={printTitle}
                buttonLabel={translate("Print", "طباعة")}
                paperWidth={297}
                paperHeight={210}
                paperMarginTop={10}
                paperMarginBottom={12}
                renderTrigger={({ onClick, disabled, label, icon }) => (
                  <Button
                    size="xs"
                    variant="light"
                    color="dark"
                    leftSection={icon}
                    onClick={onClick}
                    disabled={disabled}
                  >
                    {label}
                  </Button>
                )}
              >
                <ProductionPlanBoardPrintDocument board={boardQuery.data} filters={filters} />
              </PrintDocument>
            ) : null}
            <PermissionGuard permission={PERMISSIONS.ADD_PRODUCTION_PLAN_BATCH}>
              <Button size="xs" color="haze" leftSection={<Plus size={14} />} onClick={() => setAddOpened(true)}>
                {translate("Add batch", "إضافة دفعة")}
              </Button>
            </PermissionGuard>
          </div>
        ) : null}
      </div>

      {department ? (
        <BoardFilters filters={filters} onChange={updateParams} onClear={hasActiveFilters ? clearFilters : undefined} />
      ) : null}

      {!department ? (
        <DepartmentPicker onSelect={(next) => updateParams({ department: next })} />
      ) : boardQuery.isFetching ? (
        <LoadingSection />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading production plan", "خطأ في تحميل خطة الإنتاج")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => boardQuery.refetch() }}
          className="bg-white"
        />
      ) : boardQuery.data && boardQuery.data.rows.length === 0 ? (
        <EmptySection
          useDefaultImg
          message={
            hasActiveFilters
              ? translate("No batches match the selected filters.", "لا توجد دفعات مطابقة للفلاتر المحددة.")
              : translate("No open batches in this department.", "لا توجد دفعات مفتوحة في هذا القسم.")
          }
          className="bg-white"
        >
          {hasActiveFilters ? (
            <Button size="xs" color="haze" variant="light" onClick={clearFilters}>
              {translate("Clear filters", "مسح الفلاتر")}
            </Button>
          ) : null}
        </EmptySection>
      ) : boardQuery.data ? (
        <PlanBoardTable
          data={boardQuery.data}
          onCellClick={setCellTarget}
          onFieldClick={(field, batch) => setFieldTarget({ field, batch })}
        />
      ) : null}

      <BatchItemsModal opened={!!cellTarget} target={cellTarget} onClose={() => setCellTarget(null)} />
      <UpdateCurrentActionModal
        opened={fieldTarget?.field === "currentAction"}
        batch={fieldTarget?.field === "currentAction" ? fieldTarget.batch : null}
        onClose={() => setFieldTarget(null)}
      />
      <UpdateDeliveryDateModal
        opened={fieldTarget?.field === "plannedDeliveryDate"}
        batch={fieldTarget?.field === "plannedDeliveryDate" ? fieldTarget.batch : null}
        onClose={() => setFieldTarget(null)}
      />
      <UpdateNotesModal
        opened={fieldTarget?.field === "notes"}
        batch={fieldTarget?.field === "notes" ? fieldTarget.batch : null}
        onClose={() => setFieldTarget(null)}
      />
      {department ? <AddBatchModal opened={addOpened} department={department} onClose={() => setAddOpened(false)} /> : null}
    </div>
  );
}
