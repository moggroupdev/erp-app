"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import type { Locale } from "@/lib/i18n/config";
import type { SalesContractReceptionRow, SalesContractReceptions } from "@/types/reports";
import {
  formatReceptionQtyLines,
  isContractReviewFullyReceived,
} from "@/app/[locale]/(inner)/reports/sales/contract-receptions/components/format-reception-qty";
import {
  buildMatrixColumns,
  matrixGroupSpans,
  reportIdentityCounts,
  type MatrixColumn,
} from "@/app/[locale]/(inner)/reports/sales/contract-receptions/components/matrix-columns";
import {
  CONTRACT_RECEPTIONS_SORT_DEFAULT,
  getContractReceptionsSortLabel,
  type ContractReceptionsSort,
} from "@/app/[locale]/(inner)/reports/sales/contract-receptions/components/sort";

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

function formatNumericDate(date: number | string | Date, locale: Locale) {
  return new Date(date).toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function isCustomerColumn(column: MatrixColumn) {
  return column.kind === "identity" && column.key === "customerName";
}

function isHorizontalHeaderColumn(column: MatrixColumn) {
  return (
    column.kind === "identity" &&
    (column.key === "customerName" ||
      column.key === "workOrderNumber" ||
      column.key === "startedAt" ||
      column.key === "deliveryTime")
  );
}

function isCompactIdentityColumn(column: MatrixColumn) {
  return (
    column.kind === "identity" &&
    (column.key === "workOrderNumber" || column.key === "startedAt" || column.key === "deliveryTime")
  );
}

function isGrandTotalColumn(column: MatrixColumn) {
  return column.kind === "total" && (column.key === "grandTotal" || column.key === "grandReceived");
}

function totalColumnClass(column: MatrixColumn) {
  if (column.kind !== "total") return "";
  if (isGrandTotalColumn(column)) return "bg-teal-50 font-bold";
  return "bg-gray-100 font-bold";
}

function bodyCellBgClass(column: MatrixColumn, cancelled: boolean, fullyReceived: boolean) {
  if (cancelled) return "bg-clay-50";
  if (fullyReceived) return "bg-teal-50";
  if (column.kind === "total") {
    if (isGrandTotalColumn(column)) return "bg-teal-50";
    return "bg-gray-100";
  }
  return "bg-white";
}

function footerCellBgClass(column: MatrixColumn) {
  if (column.kind === "total") {
    if (isGrandTotalColumn(column)) return "bg-teal-100";
    return "bg-gray-300";
  }
  return "bg-gray-200";
}

function qtyCell(lines: string[]): ReactNode {
  if (lines.length === 0) return "";
  if (lines.length === 1) return lines[0];
  return (
    <div className="flex flex-col items-center gap-0.5">
      {lines.map((line, index) => (
        <span key={`${line}-${index}`} className="whitespace-nowrap">
          {line}
        </span>
      ))}
    </div>
  );
}

function cellValue(
  row: SalesContractReceptionRow | SalesContractReceptions["totals"],
  column: MatrixColumn,
  locale: Locale,
  options?: { identity?: boolean },
): ReactNode {
  if (column.kind === "identity") {
    if (!options?.identity || !("reviewNumber" in row)) return "";
    if (column.key === "reviewNumber") return row.reviewNumber;
    if (column.key === "customerName") return row.customerName;
    if (column.key === "workOrderNumber") return row.workOrderNumber ?? "";
    if (column.key === "startedAt") return row.startedAt ? formatNumericDate(row.startedAt, locale) : "";
    return row.deliveryTime ? formatNumericDate(row.deliveryTime, locale) : "";
  }

  if (column.kind === "category") {
    const cells =
      column.group === "products"
        ? row.products
        : column.group === "suppliedProducts"
          ? row.suppliedProducts
          : row.materials;
    return qtyCell(
      formatReceptionQtyLines(cells[column.column.id], locale, {
        blankZero: options?.identity === true,
        shortUnits: true,
      }),
    );
  }

  return qtyCell(formatReceptionQtyLines(row[column.key], locale, { shortUnits: true }));
}

function headerLabel(column: MatrixColumn, translate: (en: string, ar: string) => string) {
  if (column.kind === "identity") return identityLabel(column.key, translate);
  if (column.kind === "category") return column.column.title;
  return totalLabel(column.key, translate);
}

const cellBorderClass = "border border-gray-300 px-1 py-1 align-middle";
const compactIdentityCellClass = "border border-gray-300 px-2 py-1 align-middle";

function printCellClass(column: MatrixColumn) {
  return isCompactIdentityColumn(column) ? compactIdentityCellClass : cellBorderClass;
}

export default function SalesContractReceptionsPrintDocument({
  title,
  data,
  from,
  to,
  sort,
}: {
  title: string;
  data: SalesContractReceptions;
  from: string | null;
  to: string | null;
  sort: ContractReceptionsSort;
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const columns = buildMatrixColumns(data);
  const spans = matrixGroupSpans(data);
  const counts = reportIdentityCounts(data.rows);

  return (
    <div className="flex flex-col gap-4 text-[9px] text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[9px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Sales Report", "تقرير المبيعات")}
          </p>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="text-[9px] text-gray-500">{printedAt}</p>
          {(from || to) && (
            <p className="text-[9px] text-gray-500">
              {from && to
                ? translate(
                    `From ${formatNumericDate(from, locale)} to ${formatNumericDate(to, locale)}`,
                    `من ${formatNumericDate(from, locale)} إلى ${formatNumericDate(to, locale)}`,
                  )
                : from
                  ? translate(`From ${formatNumericDate(from, locale)}`, `من ${formatNumericDate(from, locale)}`)
                  : translate(`To ${formatNumericDate(to!, locale)}`, `إلى ${formatNumericDate(to!, locale)}`)}
            </p>
          )}
          {sort !== CONTRACT_RECEPTIONS_SORT_DEFAULT && (
            <p className="text-[9px] text-gray-500">
              {translate(
                `Sorted by ${getContractReceptionsSortLabel(sort, translate)}`,
                `مرتب حسب ${getContractReceptionsSortLabel(sort, translate)}`,
              )}
            </p>
          )}
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      {data.rows.length === 0 ? (
        <p className="py-2 text-[10px] text-gray-500">
          {translate("No contract reviews in this range.", "لا توجد مراجعات عقود في هذا النطاق.")}
        </p>
      ) : (
        <table className="w-full border-collapse text-[9px] leading-snug">
          <thead className="break-inside-avoid break-after-avoid">
            <tr>
              <th colSpan={2} className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}>
                {translate("Contract review", "مراجعة العقد")}
              </th>
              <th colSpan={spans.identity - 2} className={`${cellBorderClass} bg-gray-50 py-1.5 text-center`} />
              <th colSpan={spans.products} className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}>
                {translate("MOG products", "منتجات موج")}
              </th>
              <th
                colSpan={spans.suppliedProducts}
                className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}
              >
                {translate("Supplied products", "منتجات موردة")}
              </th>
              <th colSpan={spans.materials} className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}>
                {translate("Materials and spare parts", "مواد وقطع غيار")}
              </th>
              <th colSpan={spans.grand} className={`${cellBorderClass} bg-gray-50 py-1.5 text-center font-semibold`}>
                {translate("Grand totals", "الاجماليات")}
              </th>
            </tr>
            <tr>
              {columns.map((column, index) => (
                <th
                  key={index}
                  className={`${printCellClass(column)} bg-gray-50 text-center font-semibold text-gray-700 ${
                    column.kind === "total" ? "font-bold" : ""
                  } ${isCompactIdentityColumn(column) ? "w-px" : isHorizontalHeaderColumn(column) ? "" : "w-6 px-0.5"}`}
                >
                  {isHorizontalHeaderColumn(column) ? (
                    <span
                      className={
                        isCompactIdentityColumn(column)
                          ? "inline-block w-full leading-normal whitespace-normal"
                          : "whitespace-nowrap"
                      }
                    >
                      {headerLabel(column, translate)}
                    </span>
                  ) : (
                    <span
                      className="mx-auto inline-block whitespace-nowrap"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    >
                      {headerLabel(column, translate)}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => {
              const cancelled = row.cancelledAt != null;
              const fullyReceived = !cancelled && isContractReviewFullyReceived(row);
              return (
                <tr key={row.id} className={`break-inside-avoid ${cancelled ? "text-gray-400" : "text-gray-700"}`}>
                  {columns.map((column, index) => (
                    <td
                      key={index}
                      className={`${printCellClass(column)} ${
                        isCustomerColumn(column)
                          ? "w-44 max-w-44 text-start wrap-break-word whitespace-normal"
                          : `text-center whitespace-nowrap ${isCompactIdentityColumn(column) ? "w-px" : ""}`
                      } ${column.kind === "total" ? "font-bold" : ""} ${
                        cancelled || fullyReceived ? "" : totalColumnClass(column)
                      } ${bodyCellBgClass(column, cancelled, fullyReceived)} ${
                        column.kind === "identity" && (column.key === "reviewNumber" || column.key === "workOrderNumber")
                          ? "font-mono"
                          : ""
                      }`}
                    >
                      {cellValue(row, column, locale, { identity: true })}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
          <tfoot className="table-row-group">
            <tr className="break-inside-avoid font-bold text-gray-900">
              {columns.map((column, index) => (
                <td
                  key={index}
                  className={`${printCellClass(column)} py-1.5 font-bold ${
                    isCustomerColumn(column) ? "text-start" : "text-center"
                  } ${isCompactIdentityColumn(column) ? "w-px whitespace-nowrap" : ""} ${footerCellBgClass(column)}`}
                >
                  {isCustomerColumn(column) ? (
                    <div className="flex flex-col items-start gap-0.5 leading-snug">
                      <span>{translate("Total", "الاجمالي")}</span>
                      <span>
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
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}
