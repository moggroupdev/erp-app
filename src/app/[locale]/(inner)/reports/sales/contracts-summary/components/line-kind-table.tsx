"use client";

import { Table } from "@mantine/core";
import { Layers } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getSalesLineKindLabel, type SalesLineKind } from "@/lib/constants/enums/derived/sales-line-kinds";
import type { SalesContractsSummaryByLineKind } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function LineKindTable({ data }: { data: SalesContractsSummaryByLineKind[] }) {
  const { locale, translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("By Line Kind", "حسب نوع البند")}
      description={translate(
        "Active contract review lines grouped as MOG products, supplied products, or materials.",
        "بنود مراجعات العقود النشطة مجمّعة كمنتجات موج أو منتجات موردة أو مواد.",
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
                    {getSalesLineKindLabel(row.kind as SalesLineKind, locale)}
                  </Table.Td>
                  <Table.Td className="font-semibold text-gray-800">{formatQuantity(row.totalQuantity)}</Table.Td>
                  <Table.Td>{row.lineCount}</Table.Td>
                  <Table.Td>{row.contractCount}</Table.Td>
                  <Table.Td className="font-semibold text-gray-800">{formatMoney(row.totalAmount)}</Table.Td>
                  <Table.Td>{row.unpricedLineCount}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
            <Table.Tfoot className="bg-gray-50">
              <Table.Tr className="h-10 border-t border-b-0! border-gray-200 text-gray-700">
                <Table.Th>{translate("Total", "الإجمالي")}</Table.Th>
                {/* Quantities mix units and a contract can span kinds, so only lines, amount, and unpriced are summed. */}
                <Table.Th className="font-normal text-gray-400">-</Table.Th>
                <Table.Th>{data.reduce((sum, row) => sum + row.lineCount, 0)}</Table.Th>
                <Table.Th className="font-normal text-gray-400">-</Table.Th>
                <Table.Th className="font-semibold">
                  {formatMoney(data.reduce((sum, row) => sum + row.totalAmount, 0))}
                </Table.Th>
                <Table.Th>{data.reduce((sum, row) => sum + row.unpricedLineCount, 0)}</Table.Th>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
