"use client";

import { Table } from "@mantine/core";
import { Table2 } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import CopyButton from "@/components/ui/copy-button";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesProductHistoryEntry } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function EntriesTable({ data }: { data: SalesProductHistoryEntry[] }) {
  const { locale, translate, translation } = useI18n();
  const currency = translation.currency;

  return (
    <ReportCard
      title={translate("Sales History", "سجل المبيعات")}
      description={translate(
        "Active contract review lines for this product ordered by contract created date.",
        "بنود مراجعات العقود النشطة لهذا المنتج مرتبة حسب تاريخ إنشاء مراجعة العقد.",
      )}
      icon={Table2}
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
                <Table.Th className="text-gray-600">{translate("Date", "التاريخ")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Customer", "العميل")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Dimension", "الأبعاد")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Quantity", "الكمية")}</Table.Th>
                <Table.Th className="text-gray-600">
                  {translate(`Unit Price (${currency})`, `سعر الوحدة (${currency})`)}
                </Table.Th>
                <Table.Th className="text-gray-600">
                  {translate(`Amount (${currency})`, `المبلغ (${currency})`)}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.map((row) => (
                <Table.Tr key={row.contractItemId} className="text-gray-600">
                  <Table.Td>
                    <div className="flex items-center gap-1.5">
                      <ProtectedLink
                        permission={PERMISSIONS.READ_CONTRACTS}
                        href={`/sales/contracts/${row.contractId}`}
                        className="font-mono font-medium text-gray-800 hover:underline"
                      >
                        {row.contractCode}
                      </ProtectedLink>
                      <CopyButton text={row.contractCode} />
                    </div>
                  </Table.Td>
                  <Table.Td>{formatDate(row.contractCreatedAt, locale)}</Table.Td>
                  <Table.Td>
                    <ProtectedLink
                      permission={PERMISSIONS.READ_CUSTOMERS}
                      href={`/sales/customers/${row.customerId}`}
                      className="text-gray-800 hover:underline"
                    >
                      {row.customerName}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td>
                    {row.productDimension ? (
                      <span className="text-gray-800">{formatDimensionLabel(row.productDimension)}</span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </Table.Td>
                  <Table.Td className="font-semibold text-gray-800">{formatQuantity(row.quantity)}</Table.Td>
                  <Table.Td className="font-semibold text-gray-800">
                    {row.unitPrice == null ? (
                      <span className="font-normal text-gray-400">{translate("Not priced", "غير مسعّر")}</span>
                    ) : (
                      formatMoney(row.unitPrice)
                    )}
                  </Table.Td>
                  <Table.Td className="font-semibold text-gray-800">
                    {row.amount == null ? <span className="font-normal text-gray-400">-</span> : formatMoney(row.amount)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
