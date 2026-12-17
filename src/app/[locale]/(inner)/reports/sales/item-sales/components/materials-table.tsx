"use client";

import { Table } from "@mantine/core";
import type { LucideIcon } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import CopyButton from "@/components/ui/copy-button";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesItemSalesMaterialRow } from "@/types/reports";
import ReportCard from "../../components/report-card";
import { rankingTableColumns } from "./ranking-table-columns";

export default function MaterialsTable({
  title,
  description,
  nameLabel,
  icon: Icon,
  accent,
  data,
}: {
  title: string;
  description: string;
  nameLabel: string;
  icon: LucideIcon;
  accent: "teal" | "amber" | "gray" | "sky" | "rose";
  data: SalesItemSalesMaterialRow[];
}) {
  const { translate, translation } = useI18n();

  return (
    <ReportCard title={title} description={description} icon={Icon} accent={accent}>
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="w-full table-fixed text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className={`${rankingTableColumns.index} text-gray-600`}>#</Table.Th>
                <Table.Th className={`${rankingTableColumns.name} text-gray-600`}>{nameLabel}</Table.Th>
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
                <Table.Tr key={row.code} className="text-gray-600">
                  <Table.Td className={`${rankingTableColumns.index} font-medium text-gray-400`}>{index + 1}</Table.Td>
                  <Table.Td className={`${rankingTableColumns.name} truncate font-medium text-gray-800`}>
                    <ProtectedLink
                      permission={PERMISSIONS.READ_MATERIALS}
                      href={`/warehouse/materials/${row.code}`}
                      className="text-gray-800 hover:underline"
                      title={row.title}
                    >
                      {row.title}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td className={rankingTableColumns.code}>
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-mono text-xs text-gray-500">{row.code}</span>
                      <CopyButton text={row.code} />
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
            <Table.Tfoot className="bg-gray-50">
              <Table.Tr className="h-10 border-t border-b-0! border-gray-200 text-gray-700">
                <Table.Th className={rankingTableColumns.index} />
                <Table.Th className={rankingTableColumns.name}>
                  {translate("Total", "الإجمالي")}
                  <span className="ms-1 font-normal text-gray-500">
                    ({translate(`${data.length} items`, `${data.length} صنف`)})
                  </span>
                </Table.Th>
                <Table.Th className={rankingTableColumns.code} />
                {/* Quantities mix units and a contract can repeat across items, so only amount and unpriced are summed. */}
                <Table.Th className={`${rankingTableColumns.quantity} font-normal text-gray-400`}>-</Table.Th>
                <Table.Th className={`${rankingTableColumns.contracts} font-normal text-gray-400`}>-</Table.Th>
                <Table.Th className={`${rankingTableColumns.amount} font-semibold`}>
                  {formatMoney(data.reduce((sum, row) => sum + row.totalAmount, 0))}
                </Table.Th>
                <Table.Th className={rankingTableColumns.unpriced}>
                  {data.reduce((sum, row) => sum + row.unpricedLineCount, 0)}
                </Table.Th>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
