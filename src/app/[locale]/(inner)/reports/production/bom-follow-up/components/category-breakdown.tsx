"use client";

import { Table } from "@mantine/core";
import { FolderTree } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionBomFollowUpByCategory } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function CategoryBreakdown({ rows }: { rows: ProductionBomFollowUpByCategory[] }) {
  const { translate } = useI18n();

  return (
    <ReportCard
      title={translate("Status by main category", "الحالة حسب الفئة الرئيسية")}
      description={translate(
        "BOM readiness by product family, with product and dimension counts for planning follow-up.",
        "جاهزية قوائم المواد حسب عائلة المنتج، مع عدد المنتجات والمقاسات لمتابعة التخطيط.",
      )}
      icon={FolderTree}
      accent="sky"
    >
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">{translate("Main category", "الفئة الرئيسية")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Product count", "عدد المنتجات")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Dimension count", "عدد المقاسات")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Draft", "مسودة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("In Review", "قيد المراجعة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Ready", "جاهز")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => (
                <Table.Tr key={row.mainCategoryId} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-800">
                    <ProtectedLink
                      permission={PERMISSIONS.READ_PRODUCTS}
                      href={`/products?page=1&mainCategoryId=${encodeURIComponent(row.mainCategoryId)}`}
                      className="text-gray-800 hover:underline"
                      title={row.mainCategoryTitle}
                    >
                      {row.mainCategoryTitle}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td className="tabular-nums font-medium text-gray-800">{row.productCount}</Table.Td>
                  <Table.Td className="tabular-nums font-medium text-gray-800">{row.dimensionCount}</Table.Td>
                  <Table.Td className="tabular-nums">{row.draftCount}</Table.Td>
                  <Table.Td className="tabular-nums text-ochre-700">{row.inReviewCount}</Table.Td>
                  <Table.Td className="tabular-nums text-teal-700">{row.readyCount}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </ReportCard>
  );
}
