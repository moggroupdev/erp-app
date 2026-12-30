"use client";

import type { CSSProperties } from "react";
import { Table, Tooltip } from "@mantine/core";
import ProtectedLink from "@/components/ui/protected-link";
import useHasPermission from "@/hooks/use-has-permission";
import {
  getProductionPlanBatchStatusFilterLabel,
  PRODUCTION_PLAN_BATCH_STATUS_FILTERS,
  PRODUCTION_PLAN_BATCH_STATUS_SEMANTIC,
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

function metaLabel(key: Extract<PlanMatrixColumn, { kind: "meta" }>["key"], translate: (en: string, ar: string) => string) {
  switch (key) {
    case "status":
      return translate("Status", "الحالة");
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

/** Progress behind a category or total cell. Undefined when the batch has nothing in it. */
function cellProgress(row: ProductionPlanBoardRow, column: PlanMatrixColumn) {
  if (column.kind === "category") return (column.group === "products" ? row.products : row.materials)[column.column.id];
  if (column.kind === "total" && row.grandTotal.total > 0) return [row.grandTotal];
  return undefined;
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

  if (!row.cancelledAt) return label;

  return (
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
  if (!cellProgress(row, column)) return null;
  if (column.kind === "category") {
    return {
      batchId: row.id,
      group: column.group,
      categoryId: column.column.id,
      categoryTitle: column.column.title,
    };
  }
  if (column.kind === "total") return { batchId: row.id, group: "all" };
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
  showStatus,
  onCellClick,
  onFieldClick,
}: {
  data: ProductionPlanBoard;
  showStatus: boolean;
  onCellClick: (target: PlanCellTarget) => void;
  onFieldClick: (field: PlanBatchField, row: ProductionPlanBoardRow) => void;
}) {
  const { locale, translate } = useI18n();
  const canUpdateCurrentAction = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_CURRENT_ACTION);
  const canUpdateDeliveryDate = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_DELIVERY_DATE);
  const canUpdateNotes = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_NOTES);
  const columns = buildPlanMatrixColumns(data, { showStatus });

  function canEditField(row: ProductionPlanBoardRow, field: PlanBatchField) {
    if (row.state === "cancelled") return false;
    if (field === "currentAction") return canUpdateCurrentAction;
    if (field === "plannedDeliveryDate") return canUpdateDeliveryDate;
    return canUpdateNotes;
  }

  return (
    <section className="overflow-hidden rounded-xl bg-white">
      <div className="max-h-[78vh] overflow-auto">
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
                  {column.kind === "identity"
                    ? identityLabel(column.key, translate)
                    : column.kind === "category"
                      ? column.column.title
                      : column.kind === "total"
                        ? translate("Total", "الإجمالي")
                        : metaLabel(column.key, translate)}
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
