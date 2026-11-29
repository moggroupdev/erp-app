"use client";

import { Badge, Table } from "@mantine/core";
import { ClipboardList } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import {
  getProductBomStatusBadgeColor,
  getProductBomStatusLabel,
} from "@/lib/constants/enums/product-bom-status";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionBomFollowUpDimension } from "@/types/reports";
import ReportCard from "../../components/report-card";

export default function DimensionsTable({
  rows,
  pageOffset = 0,
}: {
  rows: ProductionBomFollowUpDimension[];
  pageOffset?: number;
}) {
  const { locale, translate, translation } = useI18n();

  return (
    <ReportCard
      title={translate("Dimensions", "الأبعاد")}
      description={translate(
        "Manufactured product dimensions with BOM status and line coverage.",
        "أبعاد المنتجات المصنّعة مع حالة قائمة المواد وتغطية البنود.",
      )}
      icon={ClipboardList}
      accent="teal"
    >
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">#</Table.Th>
                <Table.Th className="text-gray-600">{translate("Product", "المنتج")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Category", "الفئة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Dimension", "المقاس")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Standard", "قياسي")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("BOM Status", "حالة قائمة المواد")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Active lines", "بنود فعّالة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Discontinued", "متوقفة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Departments", "أقسام الإنتاج")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("BOM", "قائمة المواد")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row, index) => (
                <Table.Tr key={row.dimensionId} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-400">{pageOffset + index + 1}</Table.Td>
                  <Table.Td className="max-w-64">
                    <ProtectedLink
                      permission={PERMISSIONS.READ_PRODUCTS}
                      href={`/products/${row.productCode}`}
                      className="block truncate font-medium text-haze-700 hover:text-haze-800"
                    >
                      {row.productTitle}
                    </ProtectedLink>
                    <span className="mt-0.5 block truncate text-xs text-gray-400">{row.productCode}</span>
                  </Table.Td>
                  <Table.Td>
                    <span className="block text-sm text-gray-800">{row.mainCategoryTitle}</span>
                    <span className="mt-0.5 block text-xs text-gray-400">{row.subCategoryTitle}</span>
                  </Table.Td>
                  <Table.Td className="text-gray-800">
                    {formatDimensionLabel(row, translation.productDimensionUnit)}
                  </Table.Td>
                  <Table.Td>
                    {row.isStandard
                      ? translate("Yes", "نعم")
                      : translate("No", "لا")}
                  </Table.Td>
                  <Table.Td>
                    <Badge size="sm" variant="light" color={getProductBomStatusBadgeColor(row.bomStatus)} radius="md">
                      {getProductBomStatusLabel(row.bomStatus, locale)}
                    </Badge>
                  </Table.Td>
                  <Table.Td className="tabular-nums">{row.activeLineCount}</Table.Td>
                  <Table.Td className="tabular-nums">{row.discontinuedLineCount}</Table.Td>
                  <Table.Td className="tabular-nums">{row.coveredDepartmentCount}</Table.Td>
                  <Table.Td>
                    <ProtectedLink
                      permission={PERMISSIONS.READ_PRODUCT_BOMS}
                      href={`/products/${row.productCode}/boms/${row.dimensionId}`}
                      className="text-sm font-medium text-haze-700 hover:text-haze-800"
                    >
                      {translate("Open", "فتح")}
                    </ProtectedLink>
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
