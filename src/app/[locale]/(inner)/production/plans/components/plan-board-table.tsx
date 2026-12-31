"use client";

import type { CSSProperties } from "react";
import { Table, Tooltip } from "@mantine/core";
import { Info } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import useHasPermission from "@/hooks/use-has-permission";
import {
  getProductionPlanBatchStatusFilterLabel,
  PRODUCTION_PLAN_BATCH_STATUS_FILTERS,
  PRODUCTION_PLAN_BATCH_STATUS_SEMANTIC,
  type ProductionPlanBatchState,
} from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getSemanticStatusColors } from "@/lib/constants/status-colors";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoard, ProductionPlanBoardRow } from "@/types/production-plan";
import BatchCancellationDetails from "./batch-cancellation-details";
import { formatPlanProgress, isProgressComplete } from "./format-plan-qty";
import { buildPlanMatrixColumns, type PlanCellTarget, type PlanMatrixColumn } from "./matrix-columns";

function identityLabel(
  key: Extract<PlanMatrixColumn, { kind: "identity" }>["key"],
  translate: (en: string, ar: string) => string,
) {
  if (key === "reviewNumber") return translate("CR no.", "رقم المراجعة");
  if (key === "customerName") return translate("Customer", "العميل");
  return translate("Current action", "الموقف الحالي");
}

function metaLabel(
  key: Exclude<Extract<PlanMatrixColumn, { kind: "meta" }>["key"], "status">,
  translate: (en: string, ar: string) => string,
) {
  switch (key) {
    case "plannedDeliveryDate":
      return translate("Delivery", "التسليم");
    case "weekNumber":
      return translate("Week", "الأسبوع");
    case "completedPercent":
      return translate("Done %", "نسبة الإنجاز");
    case "notes":
      return translate("Notes", "ملاحظات");
  }
}

function headerAlignStyle(): CSSProperties {
  return { textAlign: "center", verticalAlign: "middle" };
}

const STATUS_HEADER_HELP: {
  status: ProductionPlanBatchState | "overdue";
  en: string;
  ar: string;
}[] = [
  {
    status: "open",
    en: "Work on this batch is still in progress, and the batch is not late.",
    ar: "العمل في هذه الدفعة ما زال جارياً، والدفعة ليست متأخرة.",
  },
  {
    status: "overdue",
    en: "Some items are still unfinished, and the planned delivery date is before today.",
    ar: "ما زالت هناك بنود غير منجزة، وتاريخ التسليم المخطط قد مرّ.",
  },
  {
    status: "completed",
    en: "At least one item was finished, and nothing is left unfinished on this batch.",
    ar: "أُنجز بند واحد على الأقل، ولم يبق عمل غير منجز في هذه الدفعة.",
  },
  {
    status: "carried_over",
    en: "Unfinished work was moved to a new batch, and no items were finished on this batch.",
    ar: "نُقل العمل غير المنجز إلى دفعة جديدة، ولم يُنجز أي بند في هذه الدفعة.",
  },
  {
    status: "cancelled",
    en: "The batch was cancelled, or every unit and material quantity on it was cancelled.",
    ar: "أُلغيت الدفعة، أو أُلغيت كل الوحدات وكميات المواد فيها.",
  },
];

function StatusColumnHeader() {
  const { locale, translate } = useI18n();

  return (
    <span className="flex items-center justify-center gap-1.5">
      {translate("Status", "الحالة")}
      <Tooltip
        multiline
        maw={275}
        withArrow
        position="bottom"
        events={{ hover: true, focus: true, touch: true }}
        styles={{ tooltip: { color: "white", fontSize: 11, fontWeight: 400, lineHeight: 1.35 } }}
        label={
          <div className="flex flex-col gap-2 p-1.5 text-start text-[11px] leading-snug font-normal text-white">
            {STATUS_HEADER_HELP.map((row) => (
              <div key={row.status} className="text-[11px] leading-snug text-white">
                <span className="font-semibold text-white">
                  {getProductionPlanBatchStatusFilterLabel(row.status, locale)}
                </span>
                {": "}
                {translate(row.en, row.ar)}
              </div>
            ))}
          </div>
        }
      >
        <button
          type="button"
          className="inline-flex rounded-full text-gray-400 hover:text-gray-600"
          aria-label={translate("Explain batch statuses", "شرح حالات الدفعة")}
        >
          <Info size={13} strokeWidth={2} />
        </button>
      </Tooltip>
    </span>
  );
}

function isStartAligned(column: PlanMatrixColumn) {
  if (column.kind === "identity") return column.key === "customerName" || column.key === "currentAction";
  return column.kind === "meta" && column.key === "notes";
}

function cellGridClass(isFirstCell: boolean) {
  if (isFirstCell) {
    return "shadow-[inset_1px_-1px_0_0_var(--mantine-color-gray-3),inset_-1px_0_0_0_var(--mantine-color-gray-3)] rtl:shadow-[inset_-1px_-1px_0_0_var(--mantine-color-gray-3),inset_1px_0_0_0_var(--mantine-color-gray-3)]";
  }
  return "shadow-[inset_-1px_-1px_0_0_var(--mantine-color-gray-3)] rtl:shadow-[inset_1px_-1px_0_0_var(--mantine-color-gray-3)]";
}

function stickyColumnClass(index: number, layer: "header" | "body") {
  const z = layer === "header" ? "z-40" : "z-20";
  if (index === 0) return `sticky start-0 ${z} w-20 min-w-20 max-w-20`;
  if (index === 1) return `sticky start-20 ${z} w-40 min-w-40 max-w-40`;
  return "";
}

function rowHasBoardItems(row: ProductionPlanBoardRow) {
  return Object.keys(row.products).length > 0 || Object.keys(row.materials).length > 0;
}

/** Progress behind a category or total cell. Undefined when the batch has nothing counted in that cell. */
function cellProgress(row: ProductionPlanBoardRow, column: PlanMatrixColumn) {
  if (column.kind === "category") return (column.group === "products" ? row.products : row.materials)[column.column.id];
  if (column.kind === "total" && row.grandTotal.total > 0) return [row.grandTotal];
  return undefined;
}

function carriedOverMessage(row: ProductionPlanBoardRow, translate: (en: string, ar: string) => string) {
  const units = row.carriedOverUnitCount;
  const materials = row.carriedOverMaterialCount;
  const unitText = units === 1 ? "1 unit" : `${units} units`;
  const materialText = materials === 1 ? "1 material line" : `${materials} material lines`;
  const unitTextAr = units === 1 ? "وحدة واحدة" : `${units} وحدات`;
  const materialTextAr = materials === 1 ? "بند مادة واحد" : `${materials} بنود مواد`;

  if (units > 0 && materials > 0) {
    return translate(
      `${unitText} and ${materialText} were carried over to a new batch.`,
      `نُقلت ${unitTextAr} و${materialTextAr} إلى دفعة جديدة.`,
    );
  }
  if (units > 0) {
    return translate(
      `${unitText} ${units === 1 ? "was" : "were"} carried over to a new batch.`,
      `نُقلت ${unitTextAr} إلى دفعة جديدة.`,
    );
  }
  return translate(
    `${materialText} ${materials === 1 ? "was" : "were"} carried over to a new batch.`,
    `نُقل ${materialTextAr} إلى دفعة جديدة.`,
  );
}

function CarriedOverInfo({ row }: { row: ProductionPlanBoardRow }) {
  const { translate } = useI18n();
  if (row.carriedOverUnitCount === 0 && row.carriedOverMaterialCount === 0) return null;

  return (
    <Tooltip
      multiline
      maw={280}
      withArrow
      position="top"
      events={{ hover: true, focus: true, touch: true }}
      styles={{ tooltip: { color: "white", fontSize: 11, fontWeight: 400, lineHeight: 1.35 } }}
      label={
        <span className="block max-w-64 text-start text-[11px] leading-snug font-normal text-white">
          {carriedOverMessage(row, translate)}
        </span>
      }
    >
      <button
        type="button"
        className="inline-flex rounded-full text-gray-400 hover:text-gray-600"
        aria-label={translate("Carried-over items", "البنود المرحّلة")}
        onClick={(event) => event.stopPropagation()}
      >
        <Info size={13} strokeWidth={2} />
      </button>
    </Tooltip>
  );
}

function BatchStatusText({ row }: { row: ProductionPlanBoardRow }) {
  const { locale } = useI18n();
  const status = row.overdue ? PRODUCTION_PLAN_BATCH_STATUS_FILTERS.OVERDUE : row.state;
  const { textClass } = getSemanticStatusColors(PRODUCTION_PLAN_BATCH_STATUS_SEMANTIC[status]);
  const label = (
    <span className={`inline-block font-semibold whitespace-nowrap ${textClass}`}>
      {getProductionPlanBatchStatusFilterLabel(status, locale)}
    </span>
  );

  const statusLabel = !row.cancelledAt ? (
    label
  ) : (
    <Tooltip
      label={
        <BatchCancellationDetails
          compact
          cancellation={{
            cancelledAt: row.cancelledAt,
            cancellationReason: row.cancellationReason,
            cancelledByUser: row.cancelledByUser,
          }}
        />
      }
      multiline
      maw={320}
      withArrow
      position="top"
    >
      {label}
    </Tooltip>
  );

  return (
    <span className="inline-flex items-center justify-center gap-1">
      {statusLabel}
      <CarriedOverInfo row={row} />
    </span>
  );
}

/** One-line text cut to the column width, with the full text in a tooltip. */
function TruncatedText({ text, className }: { text: string | null; className: string }) {
  if (!text) return null;
  return (
    <Tooltip label={<span className="whitespace-pre-wrap">{text}</span>} multiline maw={320} withArrow>
      <span className={`block truncate ${className}`}>{text}</span>
    </Tooltip>
  );
}

export type PlanBatchField = "currentAction" | "plannedDeliveryDate" | "notes";

function clickTarget(row: ProductionPlanBoardRow, column: PlanMatrixColumn): PlanCellTarget | null {
  if (column.kind === "total") return rowHasBoardItems(row) ? { batchId: row.id, group: "all" } : null;
  if (!cellProgress(row, column)) return null;
  if (column.kind === "category") {
    return {
      batchId: row.id,
      group: column.group,
      categoryId: column.column.id,
      categoryTitle: column.column.title,
    };
  }
  return null;
}

function fieldTarget(column: PlanMatrixColumn): PlanBatchField | null {
  if (column.kind === "identity" && column.key === "currentAction") return "currentAction";
  if (column.kind === "meta" && column.key === "plannedDeliveryDate") return "plannedDeliveryDate";
  if (column.kind === "meta" && column.key === "notes") return "notes";
  return null;
}

function bodyCellBgClass(row: ProductionPlanBoardRow, column: PlanMatrixColumn, clickable: boolean) {
  if (column.kind === "total") {
    if (row.overdue) return "bg-ochre-100 text-ochre-700 font-bold group-hover:bg-ochre-200";
    return `bg-gray-100 font-bold group-hover:bg-gray-200${clickable ? " hover:!bg-gray-300" : ""}`;
  }
  if (row.overdue) {
    return `bg-ochre-50 group-hover:bg-ochre-100${clickable ? " hover:!bg-ochre-200" : ""}`;
  }
  return `bg-white group-hover:bg-gray-50${clickable ? " hover:!bg-gray-100" : ""}`;
}

function cellText(row: ProductionPlanBoardRow, column: PlanMatrixColumn, locale: ReturnType<typeof useI18n>["locale"]) {
  if (column.kind === "category") {
    const cells = column.group === "products" ? row.products : row.materials;
    return formatPlanProgress(cells[column.column.id], locale);
  }
  if (column.kind === "total") {
    if (row.grandTotal.total === 0) return "";
    return `${formatQuantity(row.grandTotal.completed)}/${formatQuantity(row.grandTotal.total)}`;
  }
  if (column.kind === "meta") {
    if (column.key === "plannedDeliveryDate")
      return row.plannedDeliveryDate ? formatDate(row.plannedDeliveryDate, locale) : "";
    if (column.key === "weekNumber") return row.weekNumber == null ? "" : String(row.weekNumber);
    if (column.key === "completedPercent") return `${row.completedPercent}%`;
  }
  return "";
}

export default function PlanBoardTable({
  data,
  onCellClick,
  onFieldClick,
}: {
  data: ProductionPlanBoard;
  onCellClick: (target: PlanCellTarget) => void;
  onFieldClick: (field: PlanBatchField, row: ProductionPlanBoardRow) => void;
}) {
  const { locale, translate } = useI18n();
  const canUpdateCurrentAction = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_CURRENT_ACTION);
  const canUpdateDeliveryDate = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_DELIVERY_DATE);
  const canUpdateNotes = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_NOTES);
  const columns = buildPlanMatrixColumns(data);

  function canEditField(row: ProductionPlanBoardRow, field: PlanBatchField) {
    if (row.state === "cancelled") return false;
    if (field === "currentAction") return canUpdateCurrentAction;
    if (field === "plannedDeliveryDate") return canUpdateDeliveryDate;
    return canUpdateNotes;
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-white">
      <div className="min-h-0 flex-1 overflow-auto">
        <Table
          className="min-w-max border-separate border-spacing-0 text-xs leading-snug"
          style={{ borderCollapse: "separate", borderSpacing: 0 }}
          verticalSpacing={8}
          horizontalSpacing={6}
          highlightOnHover={false}
          withRowBorders={false}
          withColumnBorders={false}
        >
          <Table.Thead>
            <Table.Tr>
              {columns.map((column, index) => (
                <Table.Th
                  key={index}
                  style={headerAlignStyle()}
                  className={`sticky top-0 bg-gray-50 py-1.5 text-center align-middle text-xs font-semibold whitespace-normal text-gray-700 ${
                    index < 2 ? "" : "z-30"
                  } ${column.kind === "total" ? "font-bold" : ""} ${cellGridClass(index === 0)} ${stickyColumnClass(index, "header")} ${
                    column.kind === "identity" && column.key === "currentAction" ? "w-32 max-w-32 min-w-32" : ""
                  }`}
                >
                  {column.kind === "identity" ? (
                    identityLabel(column.key, translate)
                  ) : column.kind === "category" ? (
                    column.column.title
                  ) : column.kind === "total" ? (
                    translate("Total", "الإجمالي")
                  ) : column.key === "status" ? (
                    <StatusColumnHeader />
                  ) : (
                    metaLabel(column.key, translate)
                  )}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data.rows.map((row) => (
              <Table.Tr key={row.id} className={`group ${row.overdue ? "text-ochre-800" : "text-gray-700"}`}>
                {columns.map((column, index) => {
                  const target = clickTarget(row, column);
                  const field = fieldTarget(column);
                  const fieldEditable = !!field && canEditField(row, field);
                  const clickable = !!target || fieldEditable;
                  return (
                    <Table.Td
                      key={index}
                      className={`text-xs transition-colors ${isStartAligned(column) ? "text-start" : "text-center"} align-middle ${bodyCellBgClass(
                        row,
                        column,
                        clickable,
                      )} ${cellGridClass(index === 0)} ${stickyColumnClass(index, "body")} ${
                        clickable ? "cursor-pointer" : ""
                      } ${column.kind === "identity" && column.key === "currentAction" ? "w-32 max-w-32 min-w-32" : ""}`}
                      onClick={
                        target
                          ? () => onCellClick(target)
                          : fieldEditable && field
                            ? () => onFieldClick(field, row)
                            : undefined
                      }
                    >
                      {column.kind === "identity" && column.key === "reviewNumber" ? (
                        <ProtectedLink
                          permission={PERMISSIONS.READ_CONTRACTS}
                          href={`/sales/contracts/${row.contractId}`}
                          className="font-mono hover:underline"
                        >
                          {row.reviewNumber}
                        </ProtectedLink>
                      ) : column.kind === "identity" && column.key === "customerName" ? (
                        <ProtectedLink
                          permission={PERMISSIONS.READ_CUSTOMERS}
                          href={`/sales/customers/${row.customerId}`}
                          className="block max-w-40 truncate hover:underline"
                          title={row.customerName}
                        >
                          {row.customerName}
                        </ProtectedLink>
                      ) : column.kind === "meta" && column.key === "status" ? (
                        <BatchStatusText row={row} />
                      ) : column.kind === "identity" && column.key === "currentAction" ? (
                        <TruncatedText text={row.currentAction} className="max-w-32" />
                      ) : column.kind === "meta" && column.key === "notes" ? (
                        <TruncatedText text={row.notes} className="max-w-40" />
                      ) : (
                        <span className={isProgressComplete(cellProgress(row, column)) ? "text-teal-700" : ""}>
                          {cellText(row, column, locale)}
                        </span>
                      )}
                    </Table.Td>
                  );
                })}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
    </section>
  );
}
