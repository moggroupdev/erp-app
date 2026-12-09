"use client";

import { Table } from "@mantine/core";
import { FolderOpen } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesItemSalesBySubCategory } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function SubCategoryTable({ data }: { data: SalesItemSalesBySubCategory[] }) {
  const { translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("By Subcategory", "حسب الفئة الفرعية")}
      description={translate(
        "MOG product sales totals grouped by subcategory on active contract review lines.",
        "إجماليات مبيعات منتجات موج مجمّعة حسب الفئة الفرعية في بنود مراجعات العقود النشطة.",
      )}
      icon={FolderOpen}
      accent="teal"
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">{translate("Main Category", "الفئة الرئيسية")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Subcategory", "الفئة الفرعية")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Products", "المنتجات")}</Table.Th>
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
                <Table.Tr key={row.subCategoryId} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-800">{row.mainCategoryTitle}</Table.Td>
                  <Table.Td className="font-medium text-gray-800">
                    <ProtectedLink
                      permission={PERMISSIONS.READ_PRODUCTS}
                      href={`/products?page=1&mainCategoryId=${encodeURIComponent(row.mainCategoryId)}&subCategoryId=${encodeURIComponent(row.subCategoryId)}`}
                      className="text-gray-800 hover:underline"
                      title={row.subCategoryTitle}
                    >
                      {row.subCategoryTitle}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td>{row.productCount}</Table.Td>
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
