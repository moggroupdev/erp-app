import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatBaseQuantityForDisplay, formatQuantity } from "@/lib/helpers/format-quantity";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { getMaterialTypeLabel } from "@/lib/constants/enums/material-types";
import {
  getInventoryTransactionTypeLabel,
  INVENTORY_TRANSACTION_TYPES,
} from "@/lib/constants/enums/inventory-transaction-types";
import { getStockStatusLabel } from "@/lib/constants/enums/derived/stock-statuses";
import type { MaterialsStockCard } from "@/types/reports";
import {
  getLegacyStockCardSourceParts,
  getLegacyStockCardTransactionLabel,
} from "@/app/[locale]/(inner)/reports/materials/stock-card-legacy/components/stock-card-legacy-entries-table";

function formatSigned(baseQuantity: number, factor: number) {
  const formatted = formatBaseQuantityForDisplay(baseQuantity, factor);
  return baseQuantity > 0 ? `+${formatted}` : formatted;
}

export default function MaterialsStockCardLegacyPrintDocument({
  title,
  startDate,
  endDate,
  data,
  displayUnit,
  factor,
  showPermitDetails = false,
}: {
  title: string;
  startDate?: string | null;
  endDate?: string | null;
  data: MaterialsStockCard;
  displayUnit: MaterialUnit;
  factor: number;
  showPermitDetails?: boolean;
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const unitLabel = getMaterialUnitLabel(displayUnit, locale);
  const { material, summary, entries } = data;

  function formatSource(source: NonNullable<MaterialsStockCard["entries"][number]["source"]>) {
    const lines = getLegacyStockCardSourceParts(source, locale, showPermitDetails);
    return (
      <span>
        {lines.map((parts, lineIndex) => (
          <span key={lineIndex}>
            {lineIndex > 0 ? " · " : null}
            {parts.map((part, partIndex) => (
              <span key={partIndex}>
                {partIndex > 0 ? (part.printSeparator ?? " ") : null}
                <span className={part.mono ? "font-mono" : undefined}>{part.text}</span>
              </span>
            ))}
          </span>
        ))}
      </span>
    );
  }

  function typeColorClass(type: MaterialsStockCard["entries"][number]["transactionType"]) {
    return type === INVENTORY_TRANSACTION_TYPES.ISSUE ? "text-ochre-700" : "text-teal-700";
  }

  function movementColorClass(signedQuantity: number) {
    if (signedQuantity > 0) return "text-teal-700";
    if (signedQuantity < 0) return "text-ochre-700";
    return "text-gray-600";
  }

  const openingRow = [
    "",
    "",
    translate("Opening balance", "الرصيد الافتتاحي"),
    "",
    "",
    "",
    <span key="opening" className={summary.openingBalance < 0 ? "text-clay-700" : undefined}>
      {formatBaseQuantityForDisplay(summary.openingBalance, factor)}
    </span>,
  ];

  return (
    <div className="flex flex-col gap-6 text-xs text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Inventory Report", "تقرير المخزون")} - {title}
          </p>
          <h1 className="text-2xl font-semibold">{material.title}</h1>
          <p className="text-[10px] text-gray-500">
            <span className="font-medium text-gray-600">{translate("Printing date", "تاريخ الطباعة")}:</span> {printedAt}
          </p>
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      <section className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-4">
        <PrintDetail label={translate("Material Code", "كود الصنف")} value={material.code} mono />
        <PrintDetail
          label={translate("Material Type", "نوع المادة")}
          value={getMaterialTypeLabel(material.materialType, locale)}
        />
        <PrintDetail
          label={translate("Category", "الفئة")}
          value={`${material.mainCategoryTitle} / ${material.subCategoryTitle}`}
        />
        <PrintDetail label={translate("Unit of Measurement", "وحدة القياس")} value={unitLabel} />
        <PrintDetail
          label={translate("Start Date", "تاريخ البداية")}
          value={startDate ? formatDate(startDate, locale) : translate("Beginning", "البداية")}
        />
        <PrintDetail
          label={translate("End Date", "تاريخ النهاية")}
          value={endDate ? formatDate(endDate, locale) : translate("Now", "الآن")}
        />
        <PrintDetail
          label={translate(`Current quantity (${unitLabel})`, `الرصيد الحالي (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(material.currentQuantity, factor)}
        />
        <PrintDetail
          label={translate("Stock status", "حالة المخزون")}
          value={getStockStatusLabel(material.stockStatus, locale)}
        />
      </section>

      <hr className="border-gray-300" />

      <section className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-5">
        <PrintDetail
          label={translate(`Opening balance (${unitLabel})`, `الرصيد الافتتاحي (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(summary.openingBalance, factor)}
        />
        <PrintDetail
          label={translate(`Receipts (${unitLabel})`, `الوارد (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(summary.receiptsQuantity, factor)}
          valueClassName="text-xs text-teal-700"
        />
        <PrintDetail
          label={translate(`Issues (${unitLabel})`, `المنصرف (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(summary.issuesQuantity, factor)}
          valueClassName="text-xs text-ochre-700"
        />
        <PrintDetail
          label={translate(`Returns (${unitLabel})`, `المرتجع (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(summary.returnsQuantity, factor)}
          valueClassName="text-xs text-teal-700"
        />
        <PrintDetail
          label={translate(`Closing balance (${unitLabel})`, `الرصيد الختامي (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(summary.closingBalance, factor)}
        />
      </section>

      <hr className="border-gray-300" />

      <section className="flex flex-col gap-2.5">
        <PrintSectionHeading
          title={translate("Stock movements", "حركات المخزون")}
          subtitle={translate(
            "Quantities are calculated from the material's opening stock plus its inventory transactions and its non-cancelled legacy issue permits, which are counted as issues.",
            "تُحتسب الكميات من الرصيد الافتتاحي للمادة مضافاً إليه حركات المخزون الخاصة بها وأذونات الصرف المرحلية غير الملغاة، والتي تُحتسب كمنصرف.",
          )}
        />
        <PrintTable
          wrapHeaders
          headers={[
            translate("Date", "التاريخ"),
            translate("Transaction", "الحركة"),
            translate("Type", "النوع"),
            translate("Source", "المصدر"),
            translate("Entered qty", "الكمية المدخلة"),
            translate(`Movement (${unitLabel})`, `الحركة (${unitLabel})`),
            translate(`Balance (${unitLabel})`, `الرصيد (${unitLabel})`),
          ]}
          columnWidths={["16%", "11%", "9%", "20%", "14%", "14%", "16%"]}
          rows={[
            openingRow,
            ...entries.map((entry) => [
              formatDate(entry.date, locale),
              getLegacyStockCardTransactionLabel(entry),
              <span key="type" className={`font-semibold ${typeColorClass(entry.transactionType)}`}>
                {getInventoryTransactionTypeLabel(entry.transactionType, locale)}
              </span>,
              entry.source ? <span key="source">{formatSource(entry.source)}</span> : "-",
              `${formatQuantity(entry.quantity)} ${getMaterialUnitLabel(entry.unitOfMeasurementSelected, locale)}`,
              entry.signedQuantity == null ? (
                <span key="movement" className="text-ochre-700">
                  {translate("Excluded", "مستبعد")}
                </span>
              ) : (
                <span key="movement" className={`font-semibold ${movementColorClass(entry.signedQuantity)}`}>
                  {formatSigned(entry.signedQuantity, factor)}
                </span>
              ),
              <span key="balance" className={entry.runningBalance < 0 ? "text-clay-700" : undefined}>
                {formatBaseQuantityForDisplay(entry.runningBalance, factor)}
              </span>,
            ]),
          ]}
          monoColumnIndexes={[1]}
          emptyLabel={translate("No data available", "لا توجد بيانات")}
        />
        {summary.missingConversionCount > 0 ? (
          <p className="text-[10px] text-gray-500">
            {translate(
              `${summary.missingConversionCount} movement line(s) excluded because the entered unit has no conversion to the base unit.`,
              `${summary.missingConversionCount} بند حركة مستبعد لعدم وجود تحويل من الوحدة المدخلة إلى الوحدة الأساسية.`,
            )}
          </p>
        ) : null}
      </section>
    </div>
  );
}
