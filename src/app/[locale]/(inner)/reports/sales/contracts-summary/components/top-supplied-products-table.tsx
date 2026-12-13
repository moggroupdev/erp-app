"use client";

import { Table } from "@mantine/core";
import { ShoppingBag } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import CopyButton from "@/components/ui/copy-button";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesContractsSummaryTopSuppliedProduct } from "@/types/reports";
import ReportCard from "../../components/report-card";
import { rankingTableColumns } from "./ranking-table-columns";

export default function TopSuppliedProductsTable({ data }: { data: SalesContractsSummaryTopSuppliedProduct[] }) {
  const { translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("Top Supplied Products", "أعلى المنتجات الموردة")}
      description={translate(
        "Supplied products ranked by the selected sort on active contract review lines.",
        "المنتجات الموردة مرتبة حسب معيار الترتيب المحدد في بنود مراجعات العقود النشطة.",
      )}
      icon={ShoppingBag}
      accent="sky"
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="w-full table-fixed text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className={`${rankingTableColumns.index} text-gray-600`}>#</Table.Th>
                <Table.Th className={`${rankingTableColumns.name} text-gray-600`}>
                  {translate("Supplied Product", "المنتج المورد")}
                </Table.Th>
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
                <Table.Tr key={row.materialCode} className="text-gray-600">
                  <Table.Td className={`${rankingTableColumns.index} font-medium text-gray-400`}>{index + 1}</Table.Td>
                  <Table.Td className={`${rankingTableColumns.name} truncate font-medium text-gray-800`}>
                    <ProtectedLink
                      permission={PERMISSIONS.READ_MATERIALS}
                      href={`/warehouse/materials/${row.materialCode}`}
                      className="text-gray-800 hover:underline"
                      title={row.materialTitle}
                    >
                      {row.materialTitle}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td className={rankingTableColumns.code}>
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-mono text-xs text-gray-500">{row.materialCode}</span>
                      <CopyButton text={row.materialCode} />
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
