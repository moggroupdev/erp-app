"use client";

import type { CSSProperties } from "react";
import { Table } from "@mantine/core";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { formatDate } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoard, ProductionPlanBoardRow } from "@/types/production-plan";
import { formatPlanQty, hasPlanQty } from "./format-plan-qty";
import { buildPlanMatrixColumns, type PlanCellTarget, type PlanMatrixColumn } from "./matrix-columns";

function identityLabel(key: Extract<PlanMatrixColumn, { kind: "identity" }>["key"], translate: (en: string, ar: string) => string) {
  if (key === "reviewNumber") return translate("CR no.", "رقم المراجعة");
  if (key === "customerName") return translate("Customer", "العميل");
  return translate("Current action", "الموقف الحالي");
}

function metaLabel(key: Extract<PlanMatrixColumn, { kind: "meta" }>["key"], translate: (en: string, ar: string) => string) {
  switch (key) {
    case "plannedDeliveryDate":
      return translate("Delivery", "التسليم");
    case "weekNumber":
      return translate("Week", "الأسبوع");
    case "deliveredPercent":
      return translate("Done %", "نسبة الإنجاز");
    case "notes":
      return translate("Notes", "ملاحظات");
  }
}

function headerAlignStyle(): CSSProperties {
  return { textAlign: "center", verticalAlign: "middle" };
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

function cellHasQuantity(row: ProductionPlanBoardRow, column: PlanMatrixColumn) {
  if (column.kind === "category") {
    const cells = column.group === "products" ? row.products : row.materials;
    return hasPlanQty(cells[column.column.id]);
  }
  if (column.kind === "total") return row.grandTotal > 0;
  return false;
}

function clickTarget(row: ProductionPlanBoardRow, column: PlanMatrixColumn): PlanCellTarget | null {
  if (!cellHasQuantity(row, column)) return null;
  if (column.kind === "category") return { batchId: row.id, group: column.group, categoryId: column.column.id };
  if (column.kind === "total") return { batchId: row.id, group: "all" };
  return null;
}

function clickableHoverClass(row: ProductionPlanBoardRow, column: PlanMatrixColumn) {
  if (row.overdue) return "cursor-pointer transition-colors hover:bg-ochre-100 hover:underline";
  if (column.kind === "total") return "cursor-pointer transition-colors hover:bg-gray-200 hover:underline";
  return "cursor-pointer transition-colors hover:bg-haze-50 hover:underline";
}

function cellText(
  row: ProductionPlanBoardRow,
  column: PlanMatrixColumn,
  locale: ReturnType<typeof useI18n>["locale"],
) {
  if (column.kind === "identity" && column.key === "currentAction") return row.currentAction ?? "";
  if (column.kind === "category") {
    const cells = column.group === "products" ? row.products : row.materials;
    return formatPlanQty(cells[column.column.id], locale, { blankZero: true });
  }
  if (column.kind === "total") return String(row.grandTotal);
  if (column.kind === "meta") {
    if (column.key === "plannedDeliveryDate") return row.plannedDeliveryDate ? formatDate(row.plannedDeliveryDate, locale) : "";
    if (column.key === "weekNumber") return row.weekNumber == null ? "" : String(row.weekNumber);
    if (column.key === "deliveredPercent") return `${row.deliveredPercent}%`;
    return row.notes ?? "";
  }
  return "";
}

export default function PlanBoardTable({
  data,
  onCellClick,
}: {
  data: ProductionPlanBoard;
  onCellClick: (target: PlanCellTarget) => void;
}) {
  const { locale, translate } = useI18n();
  const columns = buildPlanMatrixColumns(data);

  return (
    <section className="overflow-hidden rounded-xl bg-white">
      <div className="max-h-[78vh] overflow-auto">
        <Table
          className="min-w-max border-separate border-spacing-0 text-xs leading-snug"
          style={{ borderCollapse: "separate", borderSpacing: 0 }}
          verticalSpacing={4}
          horizontalSpacing={6}
          highlightOnHover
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
                    column.kind === "identity" && column.key === "currentAction" ? "w-32 min-w-32 max-w-32" : ""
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
                  const clickable = !!target;
                  return (
                    <Table.Td
                      key={index}
                      className={`text-xs ${column.kind === "identity" && column.key === "customerName" ? "text-start" : "text-center"} align-middle ${
                        column.kind === "total"
                          ? "bg-gray-100 font-bold"
                          : row.overdue
                            ? `bg-ochre-50 ${clickable ? "" : "group-hover:bg-ochre-100"}`
                            : `bg-white ${clickable ? "" : "group-hover:bg-gray-50"}`
                      } ${cellGridClass(index === 0)} ${stickyColumnClass(index, "body")} ${
                        clickable ? clickableHoverClass(row, column) : ""
                      } ${column.kind === "identity" && column.key === "currentAction" ? "w-32 min-w-32 max-w-32" : ""}`}
                      onClick={clickable && target ? () => onCellClick(target) : undefined}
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
                      ) : (
                        <span
                          className={
                            column.kind === "meta" && column.key === "notes"
                              ? "block max-w-40 truncate"
                              : column.kind === "identity" && column.key === "currentAction"
                                ? "block max-w-32 truncate"
                                : ""
                          }
                          title={
                            column.kind === "identity" && column.key === "currentAction"
                              ? (row.currentAction ?? undefined)
                              : column.kind === "meta" && column.key === "notes"
                                ? (row.notes ?? undefined)
                                : undefined
                          }
                        >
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
