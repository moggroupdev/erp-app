"use client";

import { Badge, Table, Tooltip } from "@mantine/core";
import { Table2, TriangleAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import {
  getInventoryTransactionTypeLabel,
  INVENTORY_TRANSACTION_TYPES,
  type InventoryTransactionType,
} from "@/lib/constants/enums/inventory-transaction-types";
import { getInventoryTransactionSourceKindLabel } from "@/lib/constants/enums/derived/inventory-transaction-source-kinds";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatBaseQuantityForDisplay, formatQuantity } from "@/lib/helpers/format-quantity";
import type { MaterialsStockCardEntry } from "@/types/reports";
import ReportCard from "../../components/report-card";

export function formatSignedBaseQuantity(baseQuantity: number, factor: number) {
  const formatted = formatBaseQuantityForDisplay(baseQuantity, factor);
  return baseQuantity > 0 ? `+${formatted}` : formatted;
}

export function getTransactionTypeColor(type: InventoryTransactionType) {
  return type === INVENTORY_TRANSACTION_TYPES.ISSUE ? "ochre" : "teal";
}

export default function StockCardEntriesTable({
  entries,
  openingBalance,
  displayUnit,
  factor,
}: {
  entries: MaterialsStockCardEntry[];
  openingBalance: number;
  displayUnit: MaterialUnit;
  factor: number;
}) {
  const { locale, translate } = useI18n();
  const unitLabel = getMaterialUnitLabel(displayUnit, locale);

  return (
    <ReportCard
      title={translate("Stock movements", "حركات المخزون")}
      description={translate(
        `Inventory transaction lines for this material, oldest first. Balances are in ${unitLabel}.`,
        `بنود حركات المخزون لهذه المادة من الأقدم إلى الأحدث. الأرصدة بوحدة ${unitLabel}.`,
      )}
      icon={Table2}
      accent="sky"
    >
      <div className="overflow-x-auto rounded-xl border border-gray-100">
        <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
          <Table.Thead className="bg-gray-50">
            <Table.Tr>
              <Table.Th className="text-gray-600">{translate("Date", "التاريخ")}</Table.Th>
              <Table.Th className="text-gray-600">{translate("Transaction", "الحركة")}</Table.Th>
              <Table.Th className="text-gray-600">{translate("Type", "النوع")}</Table.Th>
              <Table.Th className="text-gray-600">{translate("Source", "المصدر")}</Table.Th>
              <Table.Th className="text-gray-600">{translate("Entered qty", "الكمية المدخلة")}</Table.Th>
              <Table.Th className="text-gray-600">{translate(`Movement (${unitLabel})`, `الحركة (${unitLabel})`)}</Table.Th>
              <Table.Th className="text-gray-600">{translate(`Balance (${unitLabel})`, `الرصيد (${unitLabel})`)}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            <Table.Tr className="bg-gray-50/60 text-gray-700">
              <Table.Td colSpan={6} className="font-medium">
                {translate("Opening balance", "الرصيد الافتتاحي")}
              </Table.Td>
              <Table.Td className="font-semibold tabular-nums">
                {formatBaseQuantityForDisplay(openingBalance, factor)}
              </Table.Td>
            </Table.Tr>
            {entries.map((entry) => {
              const convertible = entry.signedQuantity != null;
              return (
                <Table.Tr key={entry.itemId} className="text-gray-600">
                  <Table.Td>{formatDate(entry.date, locale)}</Table.Td>
                  <Table.Td>
                    <ProtectedLink
                      permission={PERMISSIONS.READ_INVENTORY_TRANSACTIONS}
                      href={`/warehouse/transactions/${entry.transactionId}`}
                      className="font-mono text-xs text-gray-800 hover:underline"
                    >
                      {entry.transactionCode}
                    </ProtectedLink>
                    {entry.legacyNumber ? <span className="ms-2 text-xs text-gray-500">{entry.legacyNumber}</span> : null}
                  </Table.Td>
                  <Table.Td>
                    <Badge variant="light" color={getTransactionTypeColor(entry.transactionType)} radius="sm">
                      {getInventoryTransactionTypeLabel(entry.transactionType, locale)}
                    </Badge>
                  </Table.Td>
                  <Table.Td className="text-xs">
                    {entry.source ? (
                      <span>
                        {getInventoryTransactionSourceKindLabel(entry.source.kind, locale)}
                        {entry.source.code ? (
                          <span className="ms-1.5 font-mono text-gray-700">{entry.source.code}</span>
                        ) : null}
                      </span>
                    ) : (
                      "-"
                    )}
                  </Table.Td>
                  <Table.Td className="tabular-nums">
                    {formatQuantity(entry.quantity)}{" "}
                    <span className="text-xs text-gray-500">
                      {getMaterialUnitLabel(entry.unitOfMeasurementSelected, locale)}
                    </span>
                  </Table.Td>
                  <Table.Td className="tabular-nums">
                    {convertible ? (
                      <span className={entry.signedQuantity! < 0 ? "text-ochre-700" : "text-teal-700"}>
                        {formatSignedBaseQuantity(entry.signedQuantity!, factor)}
                      </span>
                    ) : (
                      <Tooltip
                        withArrow
                        label={translate(
                          "Excluded because the entered unit has no conversion to the base unit.",
                          "مستبعد لعدم وجود تحويل من الوحدة المدخلة إلى الوحدة الأساسية.",
                        )}
                      >
                        <span className="text-ochre-700 inline-flex items-center gap-1">
                          <TriangleAlert size={13} />
                          {translate("Excluded", "مستبعد")}
                        </span>
                      </Tooltip>
                    )}
                  </Table.Td>
                  <Table.Td
                    className={`font-semibold tabular-nums ${entry.runningBalance < 0 ? "text-clay-700" : "text-gray-900"}`}
                  >
                    {formatBaseQuantityForDisplay(entry.runningBalance, factor)}
                  </Table.Td>
                </Table.Tr>
              );
            })}
            {entries.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={7} className="py-6 text-center text-gray-500">
                  {translate("No inventory movements in this period.", "لا توجد حركات مخزون في هذه الفترة.")}
                </Table.Td>
              </Table.Tr>
            ) : null}
          </Table.Tbody>
        </Table>
      </div>
    </ReportCard>
  );
}
