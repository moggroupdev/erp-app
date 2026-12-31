"use client";

import type { ProductionPlanBoardFilters } from "@/lib/api/production-plans";
import {
  getProductionPlanBatchStatusFilterLabel,
  PRODUCTION_PLAN_BATCH_STATUS_FILTERS,
} from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import { MATERIAL_UNIT_VALUES, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { getProductionSubDepartmentLabel } from "@/lib/constants/enums/production-sub-departments";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoard, ProductionPlanBoardRow, ProductionPlanProgressPart } from "@/types/production-plan";
import {
  buildPlanMatrixColumns,
  type PlanMatrixColumn,
} from "@/app/[locale]/(inner)/production/plans/components/matrix-columns";
import {
  formatPlanProgress,
  isProgressComplete,
} from "@/app/[locale]/(inner)/production/plans/components/format-plan-qty";

const cellBorderClass = "border border-gray-300 px-1 py-1 align-middle";

function columnHeader(column: PlanMatrixColumn, translate: (en: string, ar: string) => string) {
  if (column.kind === "identity") {
    if (column.key === "reviewNumber") return translate("CR no.", "رقم المراجعة");
    if (column.key === "customerName") return translate("Customer", "العميل");
    return translate("Current action", "الموقف الحالي");
  }
  if (column.kind === "category") return column.column.title;
  if (column.kind === "total") return translate("Total", "الإجمالي");
  if (column.key === "status") return translate("Status", "الحالة");
  if (column.key === "plannedDeliveryDate") return translate("Delivery", "التسليم");
  if (column.key === "weekNumber") return translate("Week", "الأسبوع");
  if (column.key === "completedPercent") return translate("Done %", "نسبة الإنجاز");
  return translate("Notes", "ملاحظات");
}

function isStartAligned(column: PlanMatrixColumn) {
  if (column.kind === "identity") return column.key === "customerName" || column.key === "currentAction";
  return column.kind === "meta" && column.key === "notes";
}

function isWrapColumn(column: PlanMatrixColumn) {
  return isStartAligned(column);
}

function cellProgress(row: ProductionPlanBoardRow, column: PlanMatrixColumn) {
  if (column.kind === "category") return (column.group === "products" ? row.products : row.materials)[column.column.id];
  if (column.kind === "total" && row.grandTotal.total > 0) return [row.grandTotal];
  return undefined;
}

function cellText(
  row: ProductionPlanBoardRow,
  column: PlanMatrixColumn,
  locale: ReturnType<typeof useI18n>["locale"],
) {
  if (column.kind === "identity") {
    if (column.key === "reviewNumber") return row.reviewNumber;
    if (column.key === "customerName") return row.customerName;
    return row.currentAction ?? "";
  }
  if (column.kind === "category") {
    const cells = column.group === "products" ? row.products : row.materials;
    return formatPlanProgress(cells[column.column.id], locale);
  }
  if (column.kind === "total") {
    if (row.grandTotal.total === 0) return "";
    return `${formatQuantity(row.grandTotal.completed)}/${formatQuantity(row.grandTotal.total)}`;
  }
  if (column.key === "status") {
    const status = row.overdue ? PRODUCTION_PLAN_BATCH_STATUS_FILTERS.OVERDUE : row.state;
    return getProductionPlanBatchStatusFilterLabel(status, locale);
  }
  if (column.key === "plannedDeliveryDate") return row.plannedDeliveryDate ? formatDate(row.plannedDeliveryDate, locale) : "";
  if (column.key === "weekNumber") return row.weekNumber == null ? "" : String(row.weekNumber);
  if (column.key === "completedPercent") return `${row.completedPercent}%`;
  return row.notes ?? "";
}

function bodyCellBgClass(row: ProductionPlanBoardRow, column: PlanMatrixColumn) {
  if (column.kind === "total") {
    if (row.overdue) return "bg-ochre-100 font-bold";
    return "bg-gray-100 font-bold";
  }
  if (row.overdue) return "bg-ochre-50";
  return "bg-white";
}

function groupSpans(board: ProductionPlanBoard) {
  return {
    batch: 4,
    products: board.columns.products.length,
    materials: board.columns.materials.length,
    progress: 5,
  };
}

function categoryColumnCount(board: ProductionPlanBoard) {
  return board.columns.products.length + board.columns.materials.length;
}

function sumProgressParts(partsLists: (ProductionPlanProgressPart[] | undefined)[]) {
  const totals = new Map<MaterialUnit, { completed: number; total: number }>();
  for (const parts of partsLists) {
    if (!parts) continue;
    for (const part of parts) {
      const current = totals.get(part.unit) ?? { completed: 0, total: 0 };
      current.completed += part.completed;
      current.total += part.total;
      totals.set(part.unit, current);
    }
  }
  return MATERIAL_UNIT_VALUES.filter((unit) => totals.has(unit)).map((unit) => ({
    unit,
    completed: totals.get(unit)!.completed,
    total: totals.get(unit)!.total,
  }));
}

function footerCellText(
  board: ProductionPlanBoard,
  column: PlanMatrixColumn,
  locale: ReturnType<typeof useI18n>["locale"],
  batchCountLabel: string,
) {
  if (column.kind === "identity" && column.key === "customerName") return batchCountLabel;
  if (column.kind === "category") {
    const parts = sumProgressParts(
      board.rows.map((row) => (column.group === "products" ? row.products : row.materials)[column.column.id]),
    );
    return formatPlanProgress(parts.length > 0 ? parts : undefined, locale);
  }
  if (column.kind === "total") {
    const completed = board.rows.reduce((sum, row) => sum + row.grandTotal.completed, 0);
    const total = board.rows.reduce((sum, row) => sum + row.grandTotal.total, 0);
    if (total === 0) return "";
    return `${formatQuantity(completed)}/${formatQuantity(total)}`;
  }
  if (column.kind === "meta" && column.key === "completedPercent") {
    const completed = board.rows.reduce((sum, row) => sum + row.grandTotal.completed, 0);
    const total = board.rows.reduce((sum, row) => sum + row.grandTotal.total, 0);
    if (total === 0) return "";
    return `${Math.round((completed / total) * 100)}%`;
  }
  return "";
}

export default function ProductionPlanBoardPrintDocument({
  board,
  filters,
}: {
  board: ProductionPlanBoard;
  filters: ProductionPlanBoardFilters;
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const departmentLabel = getProductionSubDepartmentLabel(board.department, locale);
  const columns = buildPlanMatrixColumns(board);
  const spans = groupSpans(board);
  const rotateCategoryHeaders = categoryColumnCount(board) > 4;
  const appliedFilters: { label: string; value: string }[] = [];
  if (filters.status !== PRODUCTION_PLAN_BATCH_STATUS_FILTERS.ALL) {
    appliedFilters.push({
      label: translate("Batch status", "حالة الدفعة"),
      value: getProductionPlanBatchStatusFilterLabel(filters.status, locale),
    });
  }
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
  const filterLine = appliedFilters.map((filter) => `${filter.label}: ${filter.value}`).join(" · ");
  const batchCountLabel = translate(
    board.rows.length === 1 ? "1 batch" : `${board.rows.length} batches`,
    board.rows.length === 1 ? "دفعة واحدة" : `${board.rows.length} دفعات`,
  );

  return (
    <div className="flex flex-col gap-3 text-[9px] text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[9px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Production plan", "خطة الإنتاج")}
          </p>
          <h1 className="text-xl font-semibold">{departmentLabel}</h1>
          {filterLine ? <p className="text-[9px] text-gray-500">{filterLine}</p> : null}
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      {board.rows.length === 0 ? (
        <p className="py-2 text-[10px] text-gray-500">{translate("No batches to print.", "لا توجد دفعات للطباعة.")}</p>
      ) : (
        <table className="w-full border-collapse text-[8px] leading-snug">
          <thead className="break-inside-avoid break-after-avoid">
            <tr>
              <th colSpan={spans.batch} className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}>
                {translate("Batch", "الدفعة")}
              </th>
              {spans.products > 0 ? (
                <th
                  colSpan={spans.products}
                  className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}
                >
                  {translate("Products", "المنتجات")}
                </th>
              ) : null}
              {spans.materials > 0 ? (
                <th
                  colSpan={spans.materials}
                  className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}
                >
                  {translate("Manufactured materials", "المواد المصنعة")}
                </th>
              ) : null}
              <th colSpan={spans.progress} className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}>
                {translate("Progress", "المتابعة")}
              </th>
            </tr>
            <tr>
              {columns.map((column, index) => {
                const rotateHeader = rotateCategoryHeaders && column.kind === "category";
                return (
                  <th
                    key={index}
                    className={`${cellBorderClass} bg-gray-50 text-center font-semibold text-gray-700 ${
                      column.kind === "total" ? "font-bold" : ""
                    } ${rotateHeader ? "w-6 px-0.5" : "whitespace-normal"}`}
                  >
                    {rotateHeader ? (
                      <span
                        className="mx-auto inline-block whitespace-nowrap"
                        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                      >
                        {columnHeader(column, translate)}
                      </span>
                    ) : (
                      columnHeader(column, translate)
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {board.rows.map((row) => (
              <tr key={row.id} className={`break-inside-avoid ${row.overdue ? "text-ochre-800" : "text-gray-700"}`}>
                {columns.map((column, index) => {
                  const complete = isProgressComplete(cellProgress(row, column));
                  return (
                    <td
                      key={index}
                      className={`${cellBorderClass} ${
                        isWrapColumn(column)
                          ? `${rotateCategoryHeaders ? "min-w-28" : "max-w-44"} text-start wrap-break-word whitespace-normal`
                          : "text-center whitespace-nowrap"
                      } ${rotateCategoryHeaders && column.kind === "category" ? "px-0.5" : ""} ${
                        column.kind === "total" ? "font-bold" : ""
                      } ${bodyCellBgClass(row, column)} ${
                        column.kind === "identity" && column.key === "reviewNumber" ? "font-mono" : ""
                      } ${complete ? "text-teal-700" : ""}`}
                    >
                      {cellText(row, column, locale)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot className="table-row-group">
            <tr className="break-inside-avoid font-bold text-gray-900">
              {columns.map((column, index) => (
                <td
                  key={index}
                  className={`${cellBorderClass} bg-gray-200 py-1.5 font-bold wrap-break-word ${
                    column.kind === "identity" && column.key === "customerName" ? "text-start" : "text-center"
                  } ${rotateCategoryHeaders && column.kind === "category" ? "px-0.5" : ""} ${
                    column.kind === "total" ? "bg-gray-300" : ""
                  }`}
                >
                  {footerCellText(board, column, locale, batchCountLabel)}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      )}

      <div className="flex flex-col gap-1">
        <hr className="border-gray-300" />
        <p className="text-[8px] text-gray-700">
          <span className="font-semibold text-gray-900">{translate("Printing date", "تاريخ الطباعة")}:</span> {printedAt}
        </p>
      </div>
    </div>
  );
}
