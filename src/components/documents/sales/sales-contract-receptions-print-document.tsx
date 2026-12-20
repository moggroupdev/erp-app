"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/hooks";
import { PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import type { SalesContractReceptionRow, SalesContractReceptions } from "@/types/reports";
import { formatReceptionQty } from "@/app/[locale]/(inner)/reports/sales/contract-receptions/components/format-reception-qty";
import {
  buildMatrixColumns,
  type MatrixColumn,
} from "@/app/[locale]/(inner)/reports/sales/contract-receptions/components/matrix-columns";

function headerLabel(column: MatrixColumn, translate: (en: string, ar: string) => string) {
  if (column.kind === "identity") {
    switch (column.key) {
      case "reviewNumber":
        return translate("Review no.", "رقم المراجعة");
      case "customerName":
        return translate("Customer", "العميل");
      case "workOrderNumber":
        return translate("Work order no.", "رقم أمر الشغل");
      case "startedAt":
        return translate("Work order date", "تاريخ أمر الشغل");
      case "deliveryTime":
        return translate("Planned delivery", "تاريخ تسليم المخطط");
    }
  }

  if (column.kind === "category") {
    const group =
      column.group === "products"
        ? translate("MOG", "موج")
        : column.group === "suppliedProducts"
          ? translate("Supplied", "مورد")
          : translate("Material", "مادة");
    return `${group} ${column.column.title}`;
  }

  switch (column.key) {
    case "productsTotal":
      return translate("MOG total", "اجمالي موج");
    case "productsReceived":
      return translate("MOG received", "تسليم موج");
    case "suppliedTotal":
      return translate("Supplied total", "اجمالي المورد");
    case "suppliedReceived":
      return translate("Supplied received", "تسليم المورد");
    case "materialsTotal":
      return translate("Materials total", "اجمالي المواد");
    case "materialsReceived":
      return translate("Materials received", "تسليم المواد");
    case "grandTotal":
      return translate("Grand total", "الاجمالي الكلي");
    case "grandReceived":
      return translate("Grand received", "اجمالي تم التسليم");
  }
}

function printCell(
  row: SalesContractReceptionRow | SalesContractReceptions["totals"],
  column: MatrixColumn,
  locale: ReturnType<typeof useI18n>["locale"],
  identityRow: boolean,
) {
  if (column.kind === "identity") {
    if (!identityRow || !("reviewNumber" in row)) return "";
    if (column.key === "reviewNumber") return row.reviewNumber;
    if (column.key === "customerName") return row.customerName;
    if (column.key === "workOrderNumber") return row.workOrderNumber ?? "";
    if (column.key === "startedAt") return row.startedAt ? formatDate(row.startedAt, locale) : "";
    return row.deliveryTime ? formatDate(row.deliveryTime, locale) : "";
  }

  if (column.kind === "category") {
    const cells =
      column.group === "products" ? row.products : column.group === "suppliedProducts" ? row.suppliedProducts : row.materials;
    return formatReceptionQty(cells[column.column.id], locale, { blankZero: identityRow });
  }

  return formatReceptionQty(row[column.key], locale);
}

function alignedCell(column: MatrixColumn, content: ReactNode, extraClass = "") {
  const isCustomer = column.kind === "identity" && column.key === "customerName";
  return (
    <div
      className={`${isCustomer ? "max-w-28 truncate text-start" : "text-center"} ${extraClass}`.trim()}
      title={typeof content === "string" ? content : undefined}
    >
      {content}
    </div>
  );
}

export default function SalesContractReceptionsPrintDocument({
  title,
  data,
  from,
  to,
}: {
  title: string;
  data: SalesContractReceptions;
  from: string | null;
  to: string | null;
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const columns = buildMatrixColumns(data);
  const headers = columns.map((column) => headerLabel(column, translate));

  const rows = data.rows.map((row) =>
    columns.map((column) => {
      const cancelled = row.cancelledAt != null;
      const cancelledClass = cancelled ? "text-gray-400" : "";
      const totalClass = column.kind === "total" ? "font-bold" : "";

      if (column.kind === "identity" && column.key === "reviewNumber") {
        return alignedCell(
          column,
          <span className={`inline-flex items-center justify-center gap-1 ${cancelledClass}`}>
            <span>{row.reviewNumber}</span>
            {cancelled ? (
              <span className="rounded bg-clay-100 px-1 text-[8px] font-semibold text-clay-700">
                {translate("Cancelled", "ملغي")}
              </span>
            ) : null}
          </span>,
        );
      }

      const value = printCell(row, column, locale, true);
      return alignedCell(column, value, `${cancelledClass} ${totalClass}`.trim());
    }),
  );

  const footerRow = columns.map((column, index) =>
    alignedCell(
      column,
      index === 0 ? translate("Total", "الاجمالي") : printCell(data.totals, column, locale, false),
      "font-bold",
    ),
  );

  return (
    <div className="flex flex-col gap-4 text-[10px] text-gray-900">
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
                    `From ${formatDate(from, locale)} to ${formatDate(to, locale)}`,
                    `من ${formatDate(from, locale)} إلى ${formatDate(to, locale)}`,
                  )
                : from
                  ? translate(`From ${formatDate(from, locale)}`, `من ${formatDate(from, locale)}`)
                  : translate(`To ${formatDate(to!, locale)}`, `إلى ${formatDate(to!, locale)}`)}
            </p>
          )}
        </div>
        <img src={logoSrc} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded object-contain" />
      </header>

      <PrintTable
        headers={headers}
        rows={rows}
        emptyLabel={translate("No contract reviews in this range.", "لا توجد مراجعات عقود في هذا النطاق.")}
        footerRow={footerRow}
        wrapHeaders
        tableClassName="text-[9px]"
        monoColumnIndexes={[0, 2]}
      />
    </div>
  );
}
