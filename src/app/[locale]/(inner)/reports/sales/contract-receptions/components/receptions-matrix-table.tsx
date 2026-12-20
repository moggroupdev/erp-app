"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Table } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { formatDate } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";
import type { SalesContractReceptionRow, SalesContractReceptions } from "@/types/reports";
import { formatReceptionQty, isContractReviewFullyReceived } from "./format-reception-qty";
import { buildMatrixColumns, matrixGroupSpans, reportIdentityCounts, type MatrixColumn } from "./matrix-columns";

function identityLabel(
  key: Extract<MatrixColumn, { kind: "identity" }>["key"],
  translate: (en: string, ar: string) => string,
) {
  switch (key) {
    case "reviewNumber":
      return translate("Review no.", "رقم المراجعة");
    case "customerName":
      return translate("Customer", "العميل");
    case "workOrderNumber":
      return translate("Work order no.", "رقم أمر الشغل");
    case "startedAt":
      return translate("Work order date", "تاريخ أمر الشغل");
    case "deliveryTime":
      return translate("Planned delivery", "تاريخ التسليم المخطط");
  }
}

function totalLabel(key: Extract<MatrixColumn, { kind: "total" }>["key"], translate: (en: string, ar: string) => string) {
  switch (key) {
    case "productsTotal":
    case "suppliedTotal":
    case "materialsTotal":
      return translate("Total", "الاجمالي");
    case "productsReceived":
    case "suppliedReceived":
    case "materialsReceived":
      return translate("Received", "مٌستلم");
    case "grandTotal":
      return translate("Grand total", "الاجمالي الكلي");
    case "grandReceived":
      return translate("Grand received", "اجمالي مٌستلم");
  }
}

function isCustomerColumn(column: MatrixColumn) {
  return column.kind === "identity" && column.key === "customerName";
}

function isGrandTotalColumn(column: MatrixColumn) {
  return column.kind === "total" && (column.key === "grandTotal" || column.key === "grandReceived");
}

function totalColumnClass(column: MatrixColumn) {
  if (column.kind !== "total") return "";
  if (isGrandTotalColumn(column)) return "bg-teal-50 font-bold";
  return "bg-gray-100 font-bold";
}

function cellAlignClass(column: MatrixColumn) {
  return isCustomerColumn(column) ? "text-start align-middle" : "text-center align-middle";
}

function cellAlignStyle(column?: MatrixColumn): CSSProperties {
  return {
    textAlign: column && isCustomerColumn(column) ? "start" : "center",
    verticalAlign: "middle",
  };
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
  const z = layer === "header" ? "z-50" : "z-20";
  if (index === 0) return `sticky start-0 ${z} w-24 min-w-24 max-w-24`;
  if (index === 1) return `sticky start-24 ${z} w-56 min-w-56 max-w-56`;
  return "";
}

function bodyCellBgClass(column: MatrixColumn, cancelled: boolean, fullyReceived: boolean) {
  if (cancelled) return "bg-clay-50 group-hover:bg-clay-100";
  if (fullyReceived) return "bg-teal-50 group-hover:bg-teal-100";
  if (column.kind === "total") {
    if (isGrandTotalColumn(column)) return "bg-teal-50 group-hover:bg-teal-100";
    return "bg-gray-100 group-hover:bg-gray-200";
  }
  return "bg-white group-hover:bg-gray-50";
}

function footerCellBgClass(column: MatrixColumn) {
  if (column.kind === "total") {
    if (isGrandTotalColumn(column)) return "bg-teal-100";
    return "bg-gray-300";
  }
  return "bg-gray-200";
}

function cellValue(
  row: SalesContractReceptionRow | SalesContractReceptions["totals"],
  column: MatrixColumn,
  locale: ReturnType<typeof useI18n>["locale"],
  options?: { identity?: boolean },
) {
  if (column.kind === "identity") {
    if (!options?.identity || !("reviewNumber" in row)) return "";
    if (column.key === "reviewNumber") return row.reviewNumber;
    if (column.key === "customerName") return row.customerName;
    if (column.key === "workOrderNumber") return row.workOrderNumber ?? "";
    if (column.key === "startedAt") return row.startedAt ? formatDate(row.startedAt, locale) : "";
    return row.deliveryTime ? formatDate(row.deliveryTime, locale) : "";
  }

  if (column.kind === "category") {
    const cells =
      column.group === "products"
        ? row.products
        : column.group === "suppliedProducts"
          ? row.suppliedProducts
          : row.materials;
    return formatReceptionQty(cells[column.column.id], locale, { blankZero: options?.identity === true });
  }

  return formatReceptionQty(row[column.key], locale);
}

export default function ReceptionsMatrixTable({ data, title }: { data: SalesContractReceptions; title: string }) {
  const { locale, translate } = useI18n();
  const columns = buildMatrixColumns(data);
  const spans = matrixGroupSpans(data);
  const counts = reportIdentityCounts(data.rows);
  const firstHeaderRowRef = useRef<HTMLTableRowElement>(null);
  const [firstHeaderRowHeight, setFirstHeaderRowHeight] = useState(0);
  const [expanded, { open: openExpanded, close: closeExpanded }] = useDisclosure(false);

  useEffect(() => {
    if (!expanded) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeExpanded();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded, closeExpanded]);

  useLayoutEffect(() => {
    const row = firstHeaderRowRef.current;
    if (!row) return;

    const updateHeight = () => setFirstHeaderRowHeight(row.offsetHeight);
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(row);
    return () => observer.disconnect();
  }, [data, expanded]);

  const fullscreenLabel = expanded
    ? translate("Exit full screen", "الخروج من ملء الشاشة")
    : translate("Full screen", "ملء الشاشة");

  const matrix = (
    <section
      className={
        expanded
          ? "fixed inset-0 z-100 flex h-dvh flex-col bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          : "overflow-hidden rounded-3xl bg-white"
      }
    >
      <div
        className={
          expanded
            ? "flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 sm:px-6"
            : "flex items-center justify-end px-5 py-3"
        }
      >
        {expanded ? <h2 className="truncate text-sm font-semibold text-gray-800 sm:text-base">{title}</h2> : null}
        <button
          type="button"
          onClick={expanded ? closeExpanded : openExpanded}
          className="text-haze-600 hover:text-haze-800 text-xs! hover:underline"
        >
          {fullscreenLabel}
        </button>
      </div>
      <div className={expanded ? "min-h-0 flex-1 overflow-auto" : "max-h-[70vh] overflow-auto"}>
        <Table
          className="min-w-max border-separate border-spacing-0 text-sm leading-snug"
          style={{ borderCollapse: "separate", borderSpacing: 0 }}
          verticalSpacing={6}
          horizontalSpacing={8}
          highlightOnHover
          withRowBorders={false}
          withColumnBorders={false}
        >
          <Table.Thead>
            <Table.Tr ref={firstHeaderRowRef}>
              <Table.Th
                colSpan={2}
                style={cellAlignStyle()}
                className={`sticky start-0 top-0 z-50 bg-gray-50 py-3 text-center align-middle text-sm font-semibold ${cellGridClass(true)}`}
              >
                {translate("Contract review", "مراجعة العقد")}
              </Table.Th>
              <Table.Th
                colSpan={spans.identity - 2}
                style={cellAlignStyle()}
                className={`sticky top-0 z-30 bg-gray-50 py-3 text-center align-middle ${cellGridClass(false)}`}
              />
              <Table.Th
                colSpan={spans.products}
                style={cellAlignStyle()}
                className={`sticky top-0 z-30 bg-gray-50 py-3 text-center align-middle text-sm font-semibold ${cellGridClass(false)}`}
              >
                {translate("MOG products", "منتجات موج")}
              </Table.Th>
              <Table.Th
                colSpan={spans.suppliedProducts}
                style={cellAlignStyle()}
                className={`sticky top-0 z-30 bg-gray-50 py-3 text-center align-middle text-sm font-semibold ${cellGridClass(false)}`}
              >
                {translate("Supplied products", "منتجات موردة")}
              </Table.Th>
              <Table.Th
                colSpan={spans.materials}
                style={cellAlignStyle()}
                className={`sticky top-0 z-30 bg-gray-50 py-3 text-center align-middle text-sm font-semibold ${cellGridClass(false)}`}
              >
                {translate("Materials and spare parts", "مواد وقطع غيار")}
              </Table.Th>
              <Table.Th
                colSpan={spans.grand}
                style={cellAlignStyle()}
                className={`sticky top-0 z-30 bg-gray-50 py-3 text-center align-middle text-sm font-semibold ${cellGridClass(false)}`}
              >
                {translate("Grand totals", "الاجماليات")}
              </Table.Th>
            </Table.Tr>
            <Table.Tr>
              {columns.map((column, index) => (
                <Table.Th
                  key={index}
                  style={{ top: firstHeaderRowHeight, ...headerAlignStyle() }}
                  className={`sticky bg-gray-50 py-3 text-center align-middle text-sm font-semibold whitespace-normal text-gray-700 ${
                    index < 2 ? "" : "z-30"
                  } ${column.kind === "total" ? "font-bold" : ""} ${cellGridClass(index === 0)} ${stickyColumnClass(index, "header")}`}
                >
                  {column.kind === "identity"
                    ? identityLabel(column.key, translate)
                    : column.kind === "category"
                      ? column.column.title
                      : totalLabel(column.key, translate)}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data.rows.map((row) => {
              const cancelled = row.cancelledAt != null;
              const fullyReceived = !cancelled && isContractReviewFullyReceived(row);
              return (
                <Table.Tr key={row.id} className={`group ${cancelled ? "text-gray-400" : "text-gray-700"}`}>
                  {columns.map((column, index) => (
                    <Table.Td
                      key={index}
                      style={cellAlignStyle(column)}
                      className={`text-sm whitespace-nowrap ${cellAlignClass(column)} ${
                        column.kind === "total" ? "font-bold" : ""
                      } ${cancelled || fullyReceived ? "" : totalColumnClass(column)} ${bodyCellBgClass(
                        column,
                        cancelled,
                        fullyReceived,
                      )} ${cellGridClass(index === 0)} ${stickyColumnClass(index, "body")} ${
                        isCustomerColumn(column) ? "max-w-56" : ""
                      } ${column.kind === "identity" && column.key === "workOrderNumber" ? "font-mono" : ""}`}
                    >
                      {column.kind === "identity" && column.key === "reviewNumber" ? (
                        <ProtectedLink
                          permission={PERMISSIONS.READ_CONTRACTS}
                          href={`/sales/contracts/${row.id}`}
                          className={`font-mono hover:underline ${cancelled ? "text-gray-400" : "text-gray-800"}`}
                        >
                          {row.reviewNumber}
                        </ProtectedLink>
                      ) : column.kind === "identity" && column.key === "customerName" ? (
                        <div className="max-w-full">
                          <ProtectedLink
                            permission={PERMISSIONS.READ_CUSTOMERS}
                            href={`/sales/customers/${row.customerId}`}
                            className={`block truncate hover:underline ${cancelled ? "text-gray-400" : ""}`}
                            title={row.customerName}
                          >
                            {row.customerName}
                          </ProtectedLink>
                        </div>
                      ) : (
                        cellValue(row, column, locale, { identity: true })
                      )}
                    </Table.Td>
                  ))}
                </Table.Tr>
              );
            })}
          </Table.Tbody>
          <Table.Tfoot>
            <Table.Tr className="border-t-2 border-gray-400 bg-gray-200 text-sm font-bold text-gray-900">
              {columns.map((column, index) => (
                <Table.Td
                  key={index}
                  style={cellAlignStyle(column)}
                  className={`py-3 text-sm font-bold ${
                    isCustomerColumn(column) ? "whitespace-normal" : "whitespace-nowrap"
                  } ${cellAlignClass(column)} ${footerCellBgClass(column)} ${cellGridClass(index === 0)} ${stickyColumnClass(
                    index,
                    "body",
                  )}`}
                >
                  {isCustomerColumn(column) ? (
                    <div className="flex flex-col items-start gap-0.5 leading-snug">
                      <span>{translate("Total", "الاجمالي")}</span>
                      <span className="text-xs font-semibold text-gray-700">
                        {translate(
                          `${counts.contracts} contracts, ${counts.customers} customers`,
                          `${counts.contracts} عقود، ${counts.customers} عملاء`,
                        )}
                      </span>
                    </div>
                  ) : column.kind === "identity" ? (
                    ""
                  ) : (
                    cellValue(data.totals, column, locale)
                  )}
                </Table.Td>
              ))}
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      </div>
    </section>
  );

  if (expanded && typeof document !== "undefined") {
    return createPortal(matrix, document.body);
  }

  return matrix;
}
