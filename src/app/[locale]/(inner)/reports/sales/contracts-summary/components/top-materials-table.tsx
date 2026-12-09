"use client";

import { Table } from "@mantine/core";
import { Boxes } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import CopyButton from "@/components/ui/copy-button";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getMaterialTypeLabel, type MaterialType } from "@/lib/constants/enums/material-types";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesContractsSummaryTopMaterial } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function TopMaterialsTable({ data }: { data: SalesContractsSummaryTopMaterial[] }) {
  const { locale, translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("Top Materials", "أعلى المواد")}
      description={translate(
        "Materials ranked by priced line amount on active contract review lines (excluding supplied products).",
        "المواد مرتبة حسب مبلغ البنود المسعّرة في بنود مراجعات العقود النشطة (باستثناء المنتجات الموردة).",
      )}
      icon={Boxes}
      accent="amber"
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">#</Table.Th>
                <Table.Th className="text-gray-600">{translate("Material", "المادة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Code", "الكود")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Type", "النوع")}</Table.Th>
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
              {data.map((row, index) => (
                <Table.Tr key={row.materialCode} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-400">{index + 1}</Table.Td>
                  <Table.Td className="max-w-60 truncate font-medium text-gray-800">
                    <ProtectedLink
                      permission={PERMISSIONS.READ_MATERIALS}
                      href={`/warehouse/materials/${row.materialCode}`}
                      className="text-gray-800 hover:underline"
                      title={row.materialTitle}
                    >
                      {row.materialTitle}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-gray-500">{row.materialCode}</span>
                      <CopyButton text={row.materialCode} />
                    </div>
                  </Table.Td>
                  <Table.Td>{getMaterialTypeLabel(row.materialType as MaterialType, locale)}</Table.Td>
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
