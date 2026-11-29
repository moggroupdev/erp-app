"use client";

import { useMemo } from "react";
import { Badge, Select, Table } from "@mantine/core";
import { ClipboardList } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import CopyButton from "@/components/ui/copy-button";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import {
  getProductBomStatusBadgeColor,
  getProductBomStatusLabel,
} from "@/lib/constants/enums/product-bom-status";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionBomFollowUpDimension } from "@/types/reports";
import ReportCard from "../../components/report-card";
import {
  BOM_FOLLOW_UP_SORT_OPTIONS,
  parseBomFollowUpSort,
  type BomFollowUpSort,
} from "./sort";

export default function DimensionsTable({
  rows,
  sortBy,
  onSortChange,
}: {
  rows: ProductionBomFollowUpDimension[];
  sortBy: BomFollowUpSort;
  onSortChange: (sort: BomFollowUpSort) => void;
}) {
  const { locale, translate, translation } = useI18n();

  const sortOptions = useMemo(
    () => BOM_FOLLOW_UP_SORT_OPTIONS.map((option) => ({ value: option.value, label: option.getLabel(translate) })),
    [translate],
  );

  return (
    <ReportCard
      title={translate("Dimensions", "الأبعاد")}
      description={translate(
        "Full list of manufactured dimensions with BOM status and active line coverage. Discontinued lines are excluded.",
        "القائمة الكاملة لأبعاد المنتجات المصنّعة مع حالة قائمة المواد وتغطية البنود الفعّالة. البنود المتوقفة مستبعدة.",
      )}
      icon={ClipboardList}
      accent="teal"
      headerAction={
        <Select
          value={sortBy}
          onChange={(value) => onSortChange(parseBomFollowUpSort(value))}
          data={sortOptions}
          label={translate("Sort by", "الترتيب حسب")}
          allowDeselect={false}
          radius="md"
          className="w-full sm:w-72"
        />
      }
    >
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
            <Table.Thead className="bg-gray-50">
              <Table.Tr>
                <Table.Th className="text-gray-600">#</Table.Th>
                <Table.Th className="text-gray-600">{translate("Code", "الكود")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Product", "المنتج")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Category", "الفئة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Dimension", "المقاس")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Standard", "نمطي")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("BOM Status", "حالة قائمة المواد")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Active lines", "بنود فعّالة")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("Departments", "أقسام الإنتاج")}</Table.Th>
                <Table.Th className="text-gray-600">{translate("BOM", "قائمة المواد")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row, index) => (
                <Table.Tr key={row.dimensionId} className="text-gray-600">
                  <Table.Td className="font-medium text-gray-400">{index + 1}</Table.Td>
                  <Table.Td>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-gray-700">{row.productCode}</span>
                      <CopyButton text={row.productCode} />
                    </div>
                  </Table.Td>
                  <Table.Td className="max-w-64">
                    <ProtectedLink
                      permission={PERMISSIONS.READ_PRODUCTS}
                      href={`/products/${row.productCode}`}
                      className="block truncate font-medium text-haze-700 hover:text-haze-800"
                    >
                      {row.productTitle}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td className="text-sm text-gray-800">
                    {row.mainCategoryTitle} / {row.subCategoryTitle}
                  </Table.Td>
                  <Table.Td className="text-gray-800">
                    {formatDimensionLabel(row, translation.productDimensionUnit)}
                  </Table.Td>
                  <Table.Td>
                    {row.isStandard ? translate("Yes", "نعم") : translate("No", "لا")}
                  </Table.Td>
                  <Table.Td>
                    <Badge size="sm" variant="light" color={getProductBomStatusBadgeColor(row.bomStatus)} radius="md">
                      {getProductBomStatusLabel(row.bomStatus, locale)}
                    </Badge>
                  </Table.Td>
                  <Table.Td className="tabular-nums">{row.activeLineCount}</Table.Td>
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
