"use client";

import { Table } from "@mantine/core";
import { Package } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import CopyButton from "@/components/ui/copy-button";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesContractsSummaryTopProduct } from "@/types/reports";
import ReportCard from "../../components/report-card";
import { rankingTableColumns } from "./ranking-table-columns";

export default function TopProductsTable({ data }: { data: SalesContractsSummaryTopProduct[] }) {
  const { translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("Top Products", "أعلى المنتجات")}
      description={translate(
        "MOG products ranked by the selected sort on active contract review lines.",
        "منتجات موج مرتبة حسب معيار الترتيب المحدد في بنود مراجعات العقود النشطة.",
      )}
      icon={Package}
      accent="teal"
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="w-full table-fixed text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className={`${rankingTableColumns.index} text-gray-600`}>#</Table.Th>
                <Table.Th className={`${rankingTableColumns.name} text-gray-600`}>{translate("Product", "المنتج")}</Table.Th>
                <Table.Th className={`${rankingTableColumns.code} text-gray-600`}>{translate("Code", "الكود")}</Table.Th>
                <Table.Th className={`${rankingTableColumns.quantity} text-gray-600`}>
                  {translate("Quantity", "الكمية")}
                </Table.Th>
                <Table.Th className={`${rankingTableColumns.contracts} text-gray-600`}>
                  {translate("Contract Reviews", "مراجعات العقود")}
                </Table.Th>
                <Table.Th className={`${rankingTableColumns.amount} text-gray-600`}>
                  {translate(`Amount (${translation.currency})`, `المبلغ (${translation.currency})`)}
                </Table.Th>
                <Table.Th className={`${rankingTableColumns.unpriced} text-gray-600`}>
                  {translate("Unpriced Lines", "بنود غير مسعّرة")}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.map((row, index) => (
                <Table.Tr key={row.productCode} className="text-gray-600">
                  <Table.Td className={`${rankingTableColumns.index} font-medium text-gray-400`}>{index + 1}</Table.Td>
                  <Table.Td className={`${rankingTableColumns.name} truncate font-medium text-gray-800`}>
                    <ProtectedLink
                      permission={PERMISSIONS.READ_PRODUCTS}
                      href={`/products/${row.productCode}`}
                      className="text-gray-800 hover:underline"
                      title={row.productTitle}
                    >
                      {row.productTitle}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td className={rankingTableColumns.code}>
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-mono text-xs text-gray-500">{row.productCode}</span>
                      <CopyButton text={row.productCode} />
                    </div>
                  </Table.Td>
                  <Table.Td className={`${rankingTableColumns.quantity} font-semibold text-gray-800`}>
                    {formatQuantity(row.totalQuantity)}
                  </Table.Td>
                  <Table.Td className={rankingTableColumns.contracts}>{row.contractCount}</Table.Td>
                  <Table.Td className={`${rankingTableColumns.amount} font-semibold text-gray-800`}>
                    {formatMoney(row.totalAmount)}
                  </Table.Td>
                  <Table.Td className={rankingTableColumns.unpriced}>{row.unpricedLineCount}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
