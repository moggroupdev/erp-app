"use client";

import { Badge, Switch, Table, Tooltip } from "@mantine/core";
import { Table2, TriangleAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import { translate as translateText } from "@/lib/i18n/utils";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { getInventoryTransactionTypeLabel } from "@/lib/constants/enums/inventory-transaction-types";
import { getInventoryTransactionSourceKindLabel } from "@/lib/constants/enums/derived/inventory-transaction-source-kinds";
import { getLegacyIssuePermitTypeLabel } from "@/lib/constants/enums/legacy-issue-permit-types";
import { getLegacyIssuePermitMaintenanceOrderTypeLabel } from "@/lib/constants/enums/legacy-issue-permit-maintenance-order-types";
import { getProductionSubDepartmentLabel } from "@/lib/constants/enums/production-sub-departments";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatBaseQuantityForDisplay, formatQuantity } from "@/lib/helpers/format-quantity";
import type { MaterialsStockCardEntry, MaterialsStockCardSource } from "@/types/reports";
import ReportCard from "../../components/report-card";
import {
  formatSignedBaseQuantity,
  getStockCardSourceLabel,
  getStockCardTransactionLabel,
  getTransactionTypeColor,
} from "../../stock-card/components/stock-card-entries-table";

export type LegacyStockCardSourcePart = { text: string; mono?: boolean; printSeparator?: string };

/** Source cell parts for the legacy stock card; legacy permit lines read "Permit <number>", plus permit details when requested. */
export function getLegacyStockCardSourceParts(
  source: MaterialsStockCardSource,
  locale: Locale,
  showPermitDetails = false,
): LegacyStockCardSourcePart[][] {
  const permit = source.legacyIssuePermit;
  if (!permit) {
    const { reference, supplierName } = getStockCardSourceLabel(source);
    const hasInvoice = (source.order?.invoiceNumbers.length ?? 0) > 0;
    const first: LegacyStockCardSourcePart[] = [{ text: getInventoryTransactionSourceKindLabel(source.kind, locale) }];
    if (reference) {
      if (hasInvoice) first.push({ text: translateText(locale, "Invoice", "فاتورة"), printSeparator: " · " });
      first.push({ text: reference, mono: true, printSeparator: hasInvoice ? " " : " · " });
    }
    const lines = [first];
    if (supplierName) lines.push([{ text: supplierName }]);
    return lines;
  }

  const permitNumber = permit.isSst ? `${permit.issuePermitNumber} (SST)` : permit.issuePermitNumber;
  const lines: LegacyStockCardSourcePart[][] = [
    [{ text: getInventoryTransactionSourceKindLabel(source.kind, locale) }, { text: permitNumber, mono: true }],
  ];
  if (!showPermitDetails) return lines;

  lines.push([{ text: getLegacyIssuePermitTypeLabel(permit.permitType, locale) }]);

  const details: LegacyStockCardSourcePart[][] = [];
  if (permit.contractNumber?.trim()) {
    details.push([{ text: translateText(locale, "Contract", "عقد") }, { text: permit.contractNumber.trim(), mono: true }]);
  }
  if (permit.maintenanceOrderNumber?.trim()) {
    details.push([
      { text: translateText(locale, "Maintenance order", "أمر صيانة") },
      { text: permit.maintenanceOrderNumber.trim(), mono: true },
    ]);
  }
  if (permit.maintenanceOrderType) {
    details.push([{ text: getLegacyIssuePermitMaintenanceOrderTypeLabel(permit.maintenanceOrderType, locale) }]);
  }
  if (permit.issueOrderNumber?.trim()) {
    details.push([
      { text: translateText(locale, "Issue order", "أمر صرف") },
      { text: permit.issueOrderNumber.trim(), mono: true },
    ]);
  }
  if (permit.productionSubDepartment) {
    details.push([{ text: getProductionSubDepartmentLabel(permit.productionSubDepartment, locale) }]);
  }
  if (details.length > 0) {
    lines.push(details.flatMap((group, index) => (index === 0 ? group : [{ text: "·" }, ...group])));
  }

  if (permit.hasMultipleCustomers) {
    lines.push([{ text: translateText(locale, "Multiple customers", "عملاء متعددون") }]);
  } else if (permit.customerName?.trim()) {
    lines.push([{ text: permit.customerName.trim() }]);
  }

  return lines;
}

export function getLegacyStockCardTransactionTarget(entry: MaterialsStockCardEntry) {
  if (entry.source?.legacyIssuePermit) {
    return {
      permission: PERMISSIONS.READ_LEGACY_ISSUE_PERMITS,
      href: `/warehouse/legacy-issue-permits/${entry.transactionId}`,
    };
  }
  return {
    permission: PERMISSIONS.READ_INVENTORY_TRANSACTIONS,
    href: `/warehouse/transactions/${entry.transactionId}`,
  };
}

export function getLegacyStockCardTransactionLabel(entry: MaterialsStockCardEntry) {
  const permit = entry.source?.legacyIssuePermit;
  if (permit?.isSst) return `${permit.issuePermitNumber} (SST)`;
  return getStockCardTransactionLabel(entry);
}

export default function StockCardLegacyEntriesTable({
  entries,
  openingBalance,
  displayUnit,
  factor,
  showPermitDetails = false,
  onShowPermitDetailsChange,
}: {
  entries: MaterialsStockCardEntry[];
  openingBalance: number;
  displayUnit: MaterialUnit;
  factor: number;
  showPermitDetails?: boolean;
  onShowPermitDetailsChange?: (value: boolean) => void;
}) {
  const { locale, translate } = useI18n();
  const unitLabel = getMaterialUnitLabel(displayUnit, locale);

  return (
    <ReportCard
      title={translate("Stock movements", "حركات المخزون")}
      description={translate(
        `Inventory transaction and legacy issue permit lines for this material, oldest first. Balances are in ${unitLabel}.`,
        `بنود حركات المخزون وأذونات الصرف المرحلية لهذه المادة من الأقدم إلى الأحدث. الأرصدة بوحدة ${unitLabel}.`,
      )}
      icon={Table2}
      accent="sky"
    >
      {onShowPermitDetailsChange ? (
        <div className="mb-3 flex justify-end">
          <Switch
            checked={showPermitDetails}
            onChange={(e) => onShowPermitDetailsChange(e.currentTarget.checked)}
            label={translate("Show permit details", "إظهار تفاصيل الإذن")}
            color="haze"
          />
        </div>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-gray-100">
        <Table className="text-nowrap" verticalSpacing="sm" highlightOnHover>
          <Table.Thead className="bg-gray-50">
            <Table.Tr>
              <Table.Th className="text-gray-600">{translate("Date", "التاريخ")}</Table.Th>
              <Table.Th className="text-gray-600">{translate("Transaction", "الحركة")}</Table.Th>
              <Table.Th className="text-gray-600">{translate("Type", "النوع")}</Table.Th>
              <Table.Th className="w-[18%] max-w-[180px] text-gray-600">{translate("Source", "المصدر")}</Table.Th>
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
              const target = getLegacyStockCardTransactionTarget(entry);
              return (
                <Table.Tr
                  key={`${entry.source?.legacyIssuePermit ? "permit" : "tx"}-${entry.itemId}`}
                  className="text-gray-600"
                >
                  <Table.Td>{formatDate(entry.date, locale)}</Table.Td>
                  <Table.Td>
                    <ProtectedLink
                      permission={target.permission}
                      href={target.href}
                      className="font-mono text-xs text-gray-800 hover:underline"
                    >
                      {getLegacyStockCardTransactionLabel(entry)}
                    </ProtectedLink>
                  </Table.Td>
                  <Table.Td>
                    <Badge
                      variant="light"
                      color={getTransactionTypeColor(entry.transactionType)}
                      radius="xl"
                      className="rounded-full"
                    >
                      {getInventoryTransactionTypeLabel(entry.transactionType, locale)}
                    </Badge>
                  </Table.Td>
                  <Table.Td className="w-[18%] max-w-[180px] text-xs whitespace-normal">
                    {entry.source ? (
                      <LegacyStockCardSourceCell source={entry.source} showPermitDetails={showPermitDetails} />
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

function LegacyStockCardSourceCell({
  source,
  showPermitDetails,
}: {
  source: MaterialsStockCardSource;
  showPermitDetails: boolean;
}) {
  const { locale } = useI18n();
  const lines = getLegacyStockCardSourceParts(source, locale, showPermitDetails);

  return (
    <div className="flex flex-col gap-0.5">
      {lines.map((parts, lineIndex) => (
        <span key={lineIndex} className={lineIndex === 0 ? undefined : "text-gray-500"}>
          {parts.map((part, partIndex) => (
            <span key={partIndex}>
              {partIndex > 0 ? " " : null}
              <span className={part.mono ? "font-mono text-gray-700" : undefined}>{part.text}</span>
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}
