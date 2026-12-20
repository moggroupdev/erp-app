"use client";

import { Badge, Table } from "@mantine/core";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { formatDate } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";
import type { SalesContractReceptionRow, SalesContractReceptions } from "@/types/reports";
import { formatReceptionQty } from "./format-reception-qty";
import { buildMatrixColumns, matrixGroupSpans, type MatrixColumn } from "./matrix-columns";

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
      return translate("Planned delivery", "تاريخ تسليم المخطط");
  }
}

function totalLabel(
  key: Extract<MatrixColumn, { kind: "total" }>["key"],
  translate: (en: string, ar: string) => string,
) {
  switch (key) {
    case "productsTotal":
    case "suppliedTotal":
    case "materialsTotal":
      return translate("Total", "الاجمالي");
    case "productsReceived":
    case "suppliedReceived":
    case "materialsReceived":
      return translate("Received", "تم التسليم");
    case "grandTotal":
      return translate("Grand total", "الاجمالي الكلي");
    case "grandReceived":
      return translate("Grand received", "اجمالي تم التسليم");
  }
}

function isCustomerColumn(column: MatrixColumn) {
  return column.kind === "identity" && column.key === "customerName";
}

function totalColumnClass(column: MatrixColumn) {
  if (column.kind !== "total") return "";
  if (column.key === "grandTotal" || column.key === "grandReceived") return "bg-teal-50 font-bold";
  return "bg-gray-100 font-bold";
}

function cellAlignClass(column: MatrixColumn) {
  return isCustomerColumn(column) ? "text-start" : "text-center";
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
      column.group === "products" ? row.products : column.group === "suppliedProducts" ? row.suppliedProducts : row.materials;
    return formatReceptionQty(cells[column.column.id], locale, { blankZero: options?.identity === true });
  }

  return formatReceptionQty(row[column.key], locale);
}

export default function ReceptionsMatrixTable({ data }: { data: SalesContractReceptions }) {
  const { locale, translate } = useI18n();
  const columns = buildMatrixColumns(data);
  const spans = matrixGroupSpans(data);

  return (
    <section className="overflow-hidden rounded-3xl bg-white">
      <div className="overflow-x-auto">
        <Table className="min-w-max text-[11px] leading-tight" verticalSpacing={4} horizontalSpacing={6} withColumnBorders>
          <Table.Thead>
            <Table.Tr>
              <Table.Th colSpan={spans.identity} className="bg-gray-50 text-center text-xs font-semibold">
                {translate("Contract review", "مراجعة العقد")}
              </Table.Th>
              <Table.Th colSpan={spans.products} className="bg-haze-50 text-center text-xs font-semibold">
                {translate("MOG products", "منتجات موج")}
              </Table.Th>
              <Table.Th colSpan={spans.suppliedProducts} className="bg-plum-50 text-center text-xs font-semibold">
                {translate("Supplied products", "منتجات موردة")}
              </Table.Th>
              <Table.Th colSpan={spans.materials} className="bg-ochre-50 text-center text-xs font-semibold">
                {translate("Materials", "مواد")}
              </Table.Th>
              <Table.Th colSpan={spans.grand} className="bg-teal-50 text-center text-xs font-semibold">
                {translate("Grand totals", "الاجماليات")}
              </Table.Th>
            </Table.Tr>
            <Table.Tr>
              {columns.map((column, index) => (
                <Table.Th
                  key={index}
                  className={`whitespace-normal text-center text-xs font-semibold text-gray-700 ${totalColumnClass(column)}`}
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
              return (
                <Table.Tr key={row.id} className={cancelled ? "text-gray-400" : "text-gray-700"}>
                  {columns.map((column, index) => (
                    <Table.Td
                      key={index}
                      className={`whitespace-nowrap text-[11px] ${cellAlignClass(column)} ${totalColumnClass(column)} ${
                        isCustomerColumn(column) ? "max-w-40" : ""
                      }`}
                    >
                      {column.kind === "identity" && column.key === "reviewNumber" ? (
                        <div className="flex items-center justify-center gap-1">
                          <ProtectedLink
                            permission={PERMISSIONS.READ_CONTRACTS}
                            href={`/sales/contracts/${row.id}`}
                            className={`font-mono hover:underline ${cancelled ? "text-gray-400" : "text-gray-800"}`}
                          >
                            {row.reviewNumber}
                          </ProtectedLink>
                          {cancelled ? (
                            <Badge size="xs" variant="light" color="clay" radius="md">
                              {translate("Cancelled", "ملغي")}
                            </Badge>
                          ) : null}
                        </div>
                      ) : column.kind === "identity" && column.key === "customerName" ? (
                        <div className="max-w-40">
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
            <Table.Tr className="border-t-2 border-gray-400 bg-gray-200 text-xs font-bold text-gray-900">
              {columns.map((column, index) => (
                <Table.Td
                  key={index}
                  className={`whitespace-nowrap text-xs font-bold ${cellAlignClass(column)} ${
                    column.kind === "total"
                      ? column.key === "grandTotal" || column.key === "grandReceived"
                        ? "bg-teal-100"
                        : "bg-gray-300"
                      : ""
                  }`}
                >
                  {column.kind === "identity" && column.key === "reviewNumber"
                    ? translate("Total", "الاجمالي")
                    : column.kind === "identity"
                      ? ""
                      : cellValue(data.totals, column, locale)}
                </Table.Td>
              ))}
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      </div>
    </section>
  );
}
