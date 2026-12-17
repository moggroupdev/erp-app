"use client";

import { useMemo } from "react";
import { Table } from "@mantine/core";
import { ClipboardList } from "lucide-react";
import CopyButton from "@/components/ui/copy-button";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import type { SalesCustomerSalesContractRow } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function ContractsTable({ data }: { data: SalesCustomerSalesContractRow[] }) {
  const { locale, translate, translation } = useI18n();

  const totals = useMemo(
    () => ({
      lines: data.reduce((sum, row) => sum + row.activeLineCount, 0),
      amount: data.reduce((sum, row) => sum + (row.totalAmount ?? 0), 0),
    }),
    [data],
  );

  return (
    <ReportCard
      title={translate("Contract Reviews", "مراجعات العقود")}
      description={translate(
        "All contract reviews for this customer in the period, newest first.",
        "كل مراجعات العقود لهذا العميل في الفترة، الأحدث أولاً.",
      )}
      icon={ClipboardList}
      accent="gray"
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">{translate("Contract Review", "مراجعة العقد")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Legacy Number", "رقم مراجعة العقد")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Date", "التاريخ")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Lines", "البنود")}</Table.Th>
                <Table.Th className="text-gray-600">
                  {translate(`Amount (${translation.currency})`, `المبلغ (${translation.currency})`)}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.map((row) => (
                <Table.Tr key={row.id} className="text-gray-600">
                  <Table.Td>
                    <div className="flex items-center gap-1.5">
                      <ProtectedLink
                        permission={PERMISSIONS.READ_CONTRACTS}
                        href={`/sales/contracts/${row.id}`}
                        className="font-mono font-medium text-gray-800 hover:underline"
                      >
                        {row.code}
                      </ProtectedLink>
                      <CopyButton text={row.code} />
                    </div>
                  </Table.Td>
                  <Table.Td className="font-mono">
                    {row.legacyNumber ? row.legacyNumber : <span className="text-gray-400">-</span>}
                  </Table.Td>
                  <Table.Td>{formatDate(row.createdAt, locale)}</Table.Td>
                  <Table.Td>{row.activeLineCount}</Table.Td>
                  <Table.Td className="font-semibold text-gray-800">
                    {row.totalAmount == null ? (
                      <span className="font-normal text-gray-400">{translate("Not priced", "غير مسعّر")}</span>
                    ) : (
                      formatMoney(row.totalAmount)
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
            <Table.Tfoot className="bg-gray-50">
              <Table.Tr className="h-10 border-t border-b-0! border-gray-200 text-gray-700">
                <Table.Th colSpan={3}>
                  {translate("Total", "الإجمالي")}
                  <span className="ms-1 font-normal text-gray-500">
                    ({translate(`${data.length} contract reviews`, `${data.length} مراجعة عقد`)})
                  </span>
                </Table.Th>
                <Table.Th>{totals.lines}</Table.Th>
                <Table.Th className="font-semibold">{formatMoney(totals.amount)}</Table.Th>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
