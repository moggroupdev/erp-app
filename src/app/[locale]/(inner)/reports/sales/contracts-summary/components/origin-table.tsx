"use client";

import { Table } from "@mantine/core";
import { GitBranch } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import type { SalesContractsSummaryByOrigin, SalesContractsSummaryOrigin } from "@/types/reports";
import ReportCard from "../../components/report-card";

function originLabel(origin: SalesContractsSummaryOrigin, translate: (en: string, ar: string) => string) {
  switch (origin) {
    case "offer":
      return translate("Offer", "عرض سعر");
    case "preview":
      return translate("Preview", "معاينة");
    case "inquiry_only":
      return translate("Inquiry only", "استفسار فقط");
    case "legacy":
      return translate("Legacy", "مرحلية");
    default:
      return origin;
  }
}

export default function OriginTable({ data }: { data: SalesContractsSummaryByOrigin[] }) {
  const { translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("By Origin", "حسب الأصل")}
      description={translate(
        "How each contract review was opened. Offer wins when both offer and preview are set.",
        "كيف فُتحت كل مراجعة عقد. العرض يتقدم عندما يوجد عرض ومعاينة معاً.",
      )}
      icon={GitBranch}
      accent="sky"
    >
      {data.every((row) => row.contractCount === 0) ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">{translate("Origin", "الأصل")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Contract Reviews", "مراجعات العقود")}</Table.Th>
                <Table.Th className="text-gray-600">
                  {translate(`Amount (${translation.currency})`, `المبلغ (${translation.currency})`)}
                </Table.Th>
                <Table.Th className="text-gray-600">{translate("Unpriced", "غير مسعّر")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.map((row) => (
                <Table.Tr key={row.origin} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-800">{originLabel(row.origin, translate)}</Table.Td>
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
