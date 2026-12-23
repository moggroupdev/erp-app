"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Table, Tooltip } from "@mantine/core";
import { TriangleAlert } from "lucide-react";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import useHasPermission from "@/hooks/use-has-permission";
import ProtectedLink from "@/components/ui/protected-link";
import UnitToggle from "@/components/ui/unit-toggle";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getMaterialTypeLabel } from "@/lib/constants/enums/material-types";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { formatBaseQuantityForDisplay } from "@/lib/helpers/format-quantity";
import type { MaterialsCurrentQuantityRow } from "@/types/reports";
import StockStatusBadge from "../../components/stock-status-badge";

const ROW_HEIGHT = 44;

export type DisplayUnitsByCode = Record<string, MaterialUnit>;

export default function CurrentQuantitiesTable({
  rows,
  displayUnits,
  onDisplayUnitChange,
}: {
  rows: MaterialsCurrentQuantityRow[];
  displayUnits: DisplayUnitsByCode;
  onDisplayUnitChange: (code: string, unit: MaterialUnit) => void;
}) {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const href = useLocaleHref();
  const canReadStockCard = useHasPermission(PERMISSIONS.READ_MATERIAL_STOCK_CARD_REPORT);
  const scrollRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    getItemKey: (index) => rows[index].code,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [rows]);

  const virtualRows = virtualizer.getVirtualItems();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom = virtualRows.length > 0 ? virtualizer.getTotalSize() - virtualRows[virtualRows.length - 1].end : 0;

  const headers = [
    { label: translate("Code", "الكود"), width: "w-[9%]" },
    { label: translate("Material", "المادة"), width: "w-[18%]" },
    { label: translate("Type", "النوع"), width: "w-[8%]" },
    { label: translate("Main Category", "الفئة الرئيسية"), width: "w-[9%]" },
    { label: translate("Subcategory", "الفئة الفرعية"), width: "w-[9%]" },
    { label: translate("Unit", "الوحدة"), width: "w-[7%]" },
    { label: translate("Opening", "الافتتاحي"), width: "w-[7%]" },
    { label: translate("Receipts", "الوارد"), width: "w-[7%]" },
    { label: translate("Issues", "المنصرف"), width: "w-[7%]" },
    { label: translate("Returns", "المرتجع"), width: "w-[6%]" },
    { label: translate("Current", "الرصيد الحالي"), width: "w-[8%]" },
    { label: translate("Minimum", "حد الطلب"), width: "w-[6%]" },
    { label: translate("Status", "الحالة"), width: "w-[9%]" },
  ];

  function stockCardHref(code: string) {
    return `/reports/materials/stock-card?materialCode=${encodeURIComponent(code)}`;
  }

  function openStockCard(code: string) {
    if (!canReadStockCard) return;
    router.push(href(stockCardHref(code)));
  }

  return (
    <div ref={scrollRef} className="max-h-[70vh] overflow-auto rounded-xl border border-gray-100">
      <Table className="min-w-[1100px] table-fixed" verticalSpacing={0} highlightOnHover>
        <colgroup>
          {headers.map((header) => (
            <col key={header.label} className={header.width} />
          ))}
        </colgroup>
        <Table.Thead className="sticky top-0 z-10 bg-gray-50">
          <Table.Tr>
            {headers.map((header) => (
              <Table.Th key={header.label} className="bg-gray-50 text-xs text-gray-600">
                {header.label}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {paddingTop > 0 ? (
            <Table.Tr aria-hidden>
              <Table.Td colSpan={headers.length} style={{ height: paddingTop, padding: 0, border: 0 }} />
            </Table.Tr>
          ) : null}
          {virtualRows.map((virtualRow) => {
            const row = rows[virtualRow.index];
            const displayUnit = displayUnits[row.code] ?? row.unitOfMeasurement;
            return (
              <UnitToggle
                key={row.code}
                baseUnit={row.unitOfMeasurement}
                unitConversions={row.unitConversions}
                value={displayUnit}
                onChange={(unit) => onDisplayUnitChange(row.code, unit)}
              >
                {({ unit, factor, toggleButton }) => (
                  <Table.Tr
                    className={`text-gray-600 ${canReadStockCard ? "cursor-pointer" : ""}`}
                    style={{ height: ROW_HEIGHT }}
                    onClick={() => openStockCard(row.code)}
                  >
                    <Table.Td className="py-1">
                      <ProtectedLink
                        permission={PERMISSIONS.READ_MATERIAL_STOCK_CARD_REPORT}
                        href={stockCardHref(row.code)}
                        className="block truncate font-mono text-xs text-gray-700 hover:underline"
                        title={row.code}
                      >
                        {row.code}
                      </ProtectedLink>
                    </Table.Td>
                    <Table.Td className="py-1">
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
                    <Table.Td className="truncate py-1 text-xs">{getMaterialTypeLabel(row.materialType, locale)}</Table.Td>
                    <Table.Td className="truncate py-1 text-xs" title={row.mainCategoryTitle}>
                      {row.mainCategoryTitle}
                    </Table.Td>
                    <Table.Td className="truncate py-1 text-xs" title={row.subCategoryTitle}>
                      {row.subCategoryTitle}
                    </Table.Td>
                    <Table.Td className="py-1 text-xs">
                      <div className="flex items-center gap-1">
                        <span className="truncate">{getMaterialUnitLabel(unit, locale)}</span>
                        {toggleButton}
                      </div>
                    </Table.Td>
                    <Table.Td className="py-1 tabular-nums">
                      {formatBaseQuantityForDisplay(row.openingQuantity, factor)}
                    </Table.Td>
                    <Table.Td className="py-1 tabular-nums">
                      {formatBaseQuantityForDisplay(row.receiptsQuantity, factor)}
                    </Table.Td>
                    <Table.Td className="py-1 tabular-nums">
                      {formatBaseQuantityForDisplay(row.issuesQuantity, factor)}
                    </Table.Td>
                    <Table.Td className="py-1 tabular-nums">
                      {formatBaseQuantityForDisplay(row.returnsQuantity, factor)}
                    </Table.Td>
                    <Table.Td
                      className={`py-1 font-semibold tabular-nums ${row.currentQuantity < 0 ? "text-clay-700" : "text-gray-900"}`}
                    >
                      {formatBaseQuantityForDisplay(row.currentQuantity, factor)}
                    </Table.Td>
                    <Table.Td className="py-1 tabular-nums">
                      {row.minimumStock == null ? "-" : formatBaseQuantityForDisplay(row.minimumStock, factor)}
                    </Table.Td>
                    <Table.Td className="py-1">
                      <StockStatusBadge status={row.stockStatus} />
                    </Table.Td>
                  </Table.Tr>
                )}
              </UnitToggle>
            );
          })}
          {paddingBottom > 0 ? (
            <Table.Tr aria-hidden>
              <Table.Td colSpan={headers.length} style={{ height: paddingBottom, padding: 0, border: 0 }} />
            </Table.Tr>
          ) : null}
        </Table.Tbody>
      </Table>
    </div>
  );
}
