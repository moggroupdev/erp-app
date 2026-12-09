"use client";

import { Table } from "@mantine/core";
import { Users } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import type { SalesContractsSummaryTopCustomer } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function TopCustomersTable({ data }: { data: SalesContractsSummaryTopCustomer[] }) {
  const { translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("Top Customers", "أعلى العملاء")}
      description={translate(
        "Customers ranked by priced contract review amount, then by contract review count.",
        "العملاء مرتبون حسب مبلغ مراجعات العقود المسعّرة، ثم حسب عدد مراجعات العقود.",
      )}
      icon={Users}
      accent="teal"
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">#</Table.Th>
                <Table.Th className="text-gray-600">{translate("Customer", "العميل")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Contract Reviews", "مراجعات العقود")}</Table.Th>
                <Table.Th className="text-gray-600">
                  {translate(`Amount (${translation.currency})`, `المبلغ (${translation.currency})`)}
                </Table.Th>
                <Table.Th className="text-gray-600">{translate("Unpriced", "غير مسعّر")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.map((row, index) => (
                <Table.Tr key={row.customerId} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-400">{index + 1}</Table.Td>
                  <Table.Td className="font-medium text-gray-800">
                    <ProtectedLink
                      permission={PERMISSIONS.READ_CUSTOMERS}
                      href={`/sales/customers/${row.customerId}`}
                      className="text-gray-800 hover:underline"
                    >
                      {row.customerName}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td>{row.contractCount}</Table.Td>
                  <Table.Td className="font-semibold text-gray-800">{formatMoney(row.totalAmount)}</Table.Td>
                  <Table.Td>{row.unpricedCount}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
