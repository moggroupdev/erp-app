"use client";

import { Table } from "@mantine/core";
import { Layers } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import {
  getSalesItemSalesKindLabel,
  type SalesItemSalesKind,
} from "@/lib/constants/enums/derived/sales-item-sales-kinds";
import type { SalesItemSalesByKind } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function KindSummaryTable({ data }: { data: SalesItemSalesByKind[] }) {
  const { locale, translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("By Kind", "حسب النوع")}
      description={translate(
        "Active contract review lines grouped as MOG products, supplied products, spare parts, or materials.",
        "بنود مراجعات العقود النشطة مجمّعة كمنتجات موج أو منتجات موردة أو قطع غيار أو مواد.",
      )}
      icon={Layers}
      accent="sky"
    >
      {data.every((row) => row.lineCount === 0) ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">{translate("Kind", "النوع")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Quantity", "الكمية")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Lines", "البنود")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Contract Reviews", "مراجعات العقود")}</Table.Th>
                <Table.Th className="text-gray-600">
                  {translate(`Amount (${translation.currency})`, `المبلغ (${translation.currency})`)}
                </Table.Th>
                <Table.Th className="text-gray-600">{translate("Unpriced Lines", "بنود غير مسعّرة")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.map((row) => (
                <Table.Tr key={row.kind} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-800">
                    {getSalesItemSalesKindLabel(row.kind as SalesItemSalesKind, locale)}
                  </Table.Td>
                  <Table.Td className="font-semibold text-gray-800">{formatQuantity(row.totalQuantity)}</Table.Td>
                  <Table.Td>{row.lineCount}</Table.Td>
                  <Table.Td>{row.contractCount}</Table.Td>
                  <Table.Td className="font-semibold text-gray-800">{formatMoney(row.totalAmount)}</Table.Td>
                  <Table.Td>{row.unpricedLineCount}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
