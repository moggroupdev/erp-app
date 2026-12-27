"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@mantine/core";
import { Plus } from "lucide-react";
import SelectProductionSubDepartment from "@/components/global/selections/enum-based/select-production-sub-department";
import PermissionGuard from "@/components/guards/permission";
import RefetchButton from "@/components/ui/refetch-button";
import EmptySection from "@/components/ui/sections/empty";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import {
  isValidProductionSubDepartment,
  PRODUCTION_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES,
  type ProductionSubDepartment,
} from "@/lib/constants/enums/production-sub-departments";
import { staleTimes } from "@/lib/constants/stale-times";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import AddBatchModal from "./components/add-batch-modal";
import BatchItemsModal from "./components/batch-items-modal";
import type { PlanCellTarget } from "./components/matrix-columns";
import PlanBoardTable from "./components/plan-board-table";

const PAGE_TITLE = { en: "Production plans", ar: "خطط الإنتاج" };
const DEFAULT_DEPARTMENT = PRODUCTION_KIND_PRODUCTION_SUB_DEPARTMENT_VALUES[0];

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const departmentParam = searchParams.get("department");
  const department: ProductionSubDepartment =
    departmentParam && isValidProductionSubDepartment(departmentParam) ? departmentParam : DEFAULT_DEPARTMENT;

  const [cellTarget, setCellTarget] = useState<PlanCellTarget | null>(null);
  const [addOpened, setAddOpened] = useState(false);

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const boardQuery = useQuery({
    queryKey: queryKeys.productionPlans.board(department),
    queryFn: ({ signal }) => productionPlansApi.getBoard({ privateRequest, department, signal }),
    staleTime: staleTimes.productionPlans,
  });

  const errorMessage = boardQuery.error ? getErrorMessage(locale, boardQuery.error) : "";
  const overdueCount = useMemo(
    () => boardQuery.data?.rows.filter((row) => row.overdue).length ?? 0,
    [boardQuery.data],
  );

  function setDepartment(next: string | null | ((current: string | null) => string | null)) {
    const resolved = typeof next === "function" ? next(department) : next;
    const params = new URLSearchParams(searchParams.toString());
    if (resolved && isValidProductionSubDepartment(resolved)) params.set("department", resolved);
    else params.delete("department");
    const query = params.toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold text-gray-800">{translate(PAGE_TITLE.en, PAGE_TITLE.ar)}</h1>
          {overdueCount > 0 ? (
            <p className="text-xs text-ochre-700">
              {translate(
                `${overdueCount} overdue batches need item updates.`,
                `${overdueCount} دفعات متأخرة تحتاج تحديث البنود.`,
              )}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SelectProductionSubDepartment
            value={department}
            setValue={setDepartment}
            size="xs"
            className="w-52"
            placeholder={translate("Select department", "اختر القسم")}
          />
          <RefetchButton isFetching={boardQuery.isFetching} onRefetch={() => boardQuery.refetch()} variant="light" />
          <PermissionGuard permission={PERMISSIONS.ADD_PRODUCTION_PLAN_BATCH}>
            <Button size="xs" color="haze" leftSection={<Plus size={14} />} onClick={() => setAddOpened(true)}>
              {translate("Add batch", "إضافة دفعة")}
            </Button>
          </PermissionGuard>
        </div>
      </div>

      {boardQuery.isFetching ? (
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
          message={translate("No remaining batches on this department board.", "لا توجد دفعات متبقية على لوحة هذا القسم.")}
          className="bg-white"
        />
      ) : boardQuery.data ? (
        <PlanBoardTable data={boardQuery.data} onCellClick={setCellTarget} />
      ) : null}

      <BatchItemsModal opened={!!cellTarget} target={cellTarget} onClose={() => setCellTarget(null)} />
      <AddBatchModal opened={addOpened} department={department} onClose={() => setAddOpened(false)} />
    </div>
  );
}
