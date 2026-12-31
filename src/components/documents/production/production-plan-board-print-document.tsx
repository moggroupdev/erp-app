import { PrintAppliedFilters, PrintTable, type PrintAppliedFilter } from "../components";
import {
  getProductionPlanBatchStatusFilterLabel,
  PRODUCTION_PLAN_BATCH_STATUS_FILTERS,
} from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import { getProductionSubDepartmentLabel } from "@/lib/constants/enums/production-sub-departments";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoard, ProductionPlanBoardRow } from "@/types/production-plan";
import {
  buildPlanMatrixColumns,
  type PlanMatrixColumn,
} from "@/app/[locale]/(inner)/production/plans/components/matrix-columns";
import {
  formatPlanProgress,
  isProgressComplete,
} from "@/app/[locale]/(inner)/production/plans/components/format-plan-qty";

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

export default function ProductionPlanBoardPrintDocument({
  board,
  appliedFilters,
}: {
  board: ProductionPlanBoard;
  appliedFilters: PrintAppliedFilter[];
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const departmentLabel = getProductionSubDepartmentLabel(board.department, locale);
  const columns = buildPlanMatrixColumns(board);
  const reviewIndex = columns.findIndex((column) => column.kind === "identity" && column.key === "reviewNumber");

  return (
    <div className="flex flex-col gap-5 text-xs text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Production plan", "خطة الإنتاج")}
          </p>
          <h1 className="text-2xl font-semibold">{departmentLabel}</h1>
          <p className="text-[10px] text-gray-500">
            <span className="font-medium text-gray-600">{translate("Printing date", "تاريخ الطباعة")}:</span> {printedAt}
          </p>
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      <PrintAppliedFilters filters={appliedFilters} />

      <PrintTable
        tableClassName="text-[8px]"
        headerClassName="text-[8px]"
        wrapHeaders
        headers={columns.map((column) => columnHeader(column, translate))}
        emptyLabel={translate("No batches to print.", "لا توجد دفعات للطباعة.")}
        monoColumnIndexes={reviewIndex >= 0 ? [reviewIndex] : []}
        rows={board.rows.map((row) =>
          columns.map((column) => {
            const text = cellText(row, column, locale);
            const complete = isProgressComplete(cellProgress(row, column));
            const className = [
              row.overdue ? "text-ochre-800" : "",
              complete ? "text-teal-700" : "",
              (column.kind === "identity" && column.key === "currentAction") ||
              (column.kind === "meta" && column.key === "notes")
                ? "wrap-break-word whitespace-pre-wrap"
                : "",
            ]
              .filter(Boolean)
              .join(" ");

            return className ? <span className={className}>{text}</span> : text;
          }),
        )}
      />

      <p className="text-[10px] text-gray-600">
        {translate(
          board.rows.length === 1 ? "1 batch" : `${board.rows.length} batches`,
          board.rows.length === 1 ? "دفعة واحدة" : `${board.rows.length} دفعات`,
        )}
      </p>
    </div>
  );
}
