"use client";

import { memo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Table, Tooltip } from "@mantine/core";
import { TriangleAlert } from "lucide-react";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import useHasPermission from "@/hooks/use-has-permission";
import ProtectedLink from "@/components/ui/protected-link";
import UnitToggle from "@/components/ui/unit-toggle";
import { PERMISSIONS, type Permission } from "@/lib/constants/enums/permissions";
import { getMaterialTypeLabel } from "@/lib/constants/enums/material-types";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { formatBaseQuantityForDisplay } from "@/lib/helpers/format-quantity";
import type { MaterialsCurrentQuantityRow } from "@/types/reports";
import StockStatusBadge from "../../components/stock-status-badge";

export type DisplayUnitsByCode = Record<string, MaterialUnit>;

type StockCardTarget = {
  path: string;
  permission: Permission;
};

const DEFAULT_STOCK_CARD_TARGET: StockCardTarget = {
  path: "/reports/materials/stock-card",
  permission: PERMISSIONS.READ_MATERIAL_STOCK_CARD_REPORT,
};

function stockCardHref(path: string, code: string) {
  return `${path}?materialCode=${encodeURIComponent(code)}`;
}

export default function CurrentQuantitiesTable({
  rows,
  displayUnits,
  onDisplayUnitChange,
  stockCardTarget = DEFAULT_STOCK_CARD_TARGET,
}: {
  rows: MaterialsCurrentQuantityRow[];
  displayUnits: DisplayUnitsByCode;
  onDisplayUnitChange: (code: string, unit: MaterialUnit) => void;
  stockCardTarget?: StockCardTarget;
}) {
  const { translate } = useI18n();
  const router = useRouter();
  const href = useLocaleHref();
  const canReadStockCard = useHasPermission(stockCardTarget.permission);

  const headers = [
    { label: translate("Code", "الكود"), width: "w-[9%]" },
    { label: translate("Material", "المادة"), width: "w-[17%]" },
    { label: translate("Type", "النوع"), width: "w-[8%]" },
    { label: translate("Main Category", "الفئة الرئيسية"), width: "w-[9%]" },
    { label: translate("Subcategory", "الفئة الفرعية"), width: "w-[9%]" },
    { label: translate("Unit", "الوحدة"), width: "w-[7%]" },
    { label: translate("Opening", "الافتتاحي"), width: "w-[7%]" },
    { label: translate("Receipts", "الوارد"), width: "w-[7%]" },
    { label: translate("Issues", "المنصرف"), width: "w-[7%]" },
    { label: translate("Returns", "المرتجع"), width: "w-[6%]" },
    { label: translate("Current", "الرصيد الحالي"), width: "w-[7%]" },
    { label: translate("Minimum", "حد الطلب"), width: "w-[6%]" },
    { label: translate("Status", "الحالة"), width: "w-[11%]" },
  ];

  const openStockCard = useCallback(
    (code: string) => {
      if (!canReadStockCard) return;
      router.push(href(stockCardHref(stockCardTarget.path, code)));
    },
    [canReadStockCard, href, router, stockCardTarget.path],
  );

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100">
      <Table className="min-w-[1100px] table-fixed" verticalSpacing="xs" highlightOnHover>
        <colgroup>
          {headers.map((header) => (
            <col key={header.label} className={header.width} />
          ))}
        </colgroup>
        <Table.Thead className="bg-gray-50">
          <Table.Tr>
            {headers.map((header) => (
              <Table.Th key={header.label} className="bg-gray-50 text-xs text-gray-600">
                {header.label}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((row) => (
            <CurrentQuantityRow
              key={row.code}
              row={row}
              displayUnit={displayUnits[row.code] ?? row.unitOfMeasurement}
              canReadStockCard={canReadStockCard}
              stockCardTarget={stockCardTarget}
              onOpen={openStockCard}
              onDisplayUnitChange={onDisplayUnitChange}
            />
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

const CurrentQuantityRow = memo(function CurrentQuantityRow({
  row,
  displayUnit,
  canReadStockCard,
  stockCardTarget,
  onOpen,
  onDisplayUnitChange,
}: {
  row: MaterialsCurrentQuantityRow;
  displayUnit: MaterialUnit;
  canReadStockCard: boolean;
  stockCardTarget: StockCardTarget;
  onOpen: (code: string) => void;
  onDisplayUnitChange: (code: string, unit: MaterialUnit) => void;
}) {
  const { locale, translate } = useI18n();

  return (
    <UnitToggle
      baseUnit={row.unitOfMeasurement}
      unitConversions={row.unitConversions}
      value={displayUnit}
      onChange={(unit) => onDisplayUnitChange(row.code, unit)}
    >
      {({ unit, factor, toggleButton }) => (
        <Table.Tr
          className={`text-gray-600 [contain-intrinsic-size:auto_44px] [content-visibility:auto] ${canReadStockCard ? "cursor-pointer" : ""}`}
          onClick={() => onOpen(row.code)}
        >
          <Table.Td>
            <ProtectedLink
              permission={stockCardTarget.permission}
              href={stockCardHref(stockCardTarget.path, row.code)}
              className="block truncate font-mono text-xs text-gray-700 hover:underline"
              title={row.code}
            >
              {row.code}
            </ProtectedLink>
          </Table.Td>
          <Table.Td>
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-medium text-gray-800" title={row.title}>
                {row.title}
              </span>
              {row.missingConversionCount > 0 ? (
                <Tooltip
                  withArrow
                  label={translate(
                    `${row.missingConversionCount} movement line${row.missingConversionCount === 1 ? "" : "s"} excluded (missing unit conversion).`,
                    `${row.missingConversionCount} بند حركة مستبعد (تحويل وحدة مفقود).`,
                  )}
                >
                  <TriangleAlert size={14} className="text-ochre-600 shrink-0" />
                </Tooltip>
              ) : null}
            </div>
          </Table.Td>
          <Table.Td className="truncate font-sans text-xs">{getMaterialTypeLabel(row.materialType, locale)}</Table.Td>
          <Table.Td className="truncate font-sans text-xs" title={row.mainCategoryTitle}>
            {row.mainCategoryTitle}
          </Table.Td>
          <Table.Td className="truncate font-sans text-xs" title={row.subCategoryTitle}>
            {row.subCategoryTitle}
          </Table.Td>
          <Table.Td className="text-xs">
            <div className="flex items-center gap-1">
              <span className="truncate">{getMaterialUnitLabel(unit, locale)}</span>
              {toggleButton}
            </div>
          </Table.Td>
          <Table.Td className="tabular-nums">{formatBaseQuantityForDisplay(row.openingQuantity, factor)}</Table.Td>
          <Table.Td className="tabular-nums">{formatBaseQuantityForDisplay(row.receiptsQuantity, factor)}</Table.Td>
          <Table.Td className="tabular-nums">{formatBaseQuantityForDisplay(row.issuesQuantity, factor)}</Table.Td>
          <Table.Td className="tabular-nums">{formatBaseQuantityForDisplay(row.returnsQuantity, factor)}</Table.Td>
          <Table.Td className={`font-semibold tabular-nums ${row.currentQuantity < 0 ? "text-clay-700" : "text-gray-900"}`}>
            {formatBaseQuantityForDisplay(row.currentQuantity, factor)}
          </Table.Td>
          <Table.Td className="tabular-nums">
            {row.minimumStock == null ? "-" : formatBaseQuantityForDisplay(row.minimumStock, factor)}
          </Table.Td>
          <Table.Td className="whitespace-nowrap">
            <StockStatusBadge status={row.stockStatus} className="whitespace-nowrap" />
          </Table.Td>
        </Table.Tr>
      )}
    </UnitToggle>
  );
});
