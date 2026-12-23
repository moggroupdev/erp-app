import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatBaseQuantityForDisplay, formatQuantity } from "@/lib/helpers/format-quantity";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { getMaterialTypeLabel } from "@/lib/constants/enums/material-types";
import { getInventoryTransactionTypeLabel } from "@/lib/constants/enums/inventory-transaction-types";
import { getInventoryTransactionSourceKindLabel } from "@/lib/constants/enums/derived/inventory-transaction-source-kinds";
import { getStockStatusLabel } from "@/lib/constants/enums/derived/stock-statuses";
import type { MaterialsStockCard } from "@/types/reports";

function formatSigned(baseQuantity: number, factor: number) {
  const formatted = formatBaseQuantityForDisplay(baseQuantity, factor);
  return baseQuantity > 0 ? `+${formatted}` : formatted;
}

export default function MaterialsStockCardPrintDocument({
  title,
  startDate,
  endDate,
  data,
  displayUnit,
  factor,
}: {
  title: string;
  startDate?: string | null;
  endDate?: string | null;
  data: MaterialsStockCard;
  displayUnit: MaterialUnit;
  factor: number;
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const unitLabel = getMaterialUnitLabel(displayUnit, locale);
  const { material, summary, entries } = data;

  const openingRow = [
    "",
    "",
    translate("Opening balance", "الرصيد الافتتاحي"),
    "",
    "",
    "",
    formatBaseQuantityForDisplay(summary.openingBalance, factor),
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
        />
        <PrintDetail
          label={translate(`Issues (${unitLabel})`, `المنصرف (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(summary.issuesQuantity, factor)}
        />
        <PrintDetail
          label={translate(`Returns (${unitLabel})`, `المرتجع (${unitLabel})`)}
          value={formatBaseQuantityForDisplay(summary.returnsQuantity, factor)}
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
            "Quantities are calculated from the material's opening stock plus its inventory transactions only.",
            "تُحتسب الكميات من الرصيد الافتتاحي للمادة مضافاً إليه حركات المخزون الخاصة بها فقط.",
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
          columnWidths={["14%", "16%", "12%", "22%", "12%", "12%", "12%"]}
          rows={[
            openingRow,
            ...entries.map((entry) => [
              formatDate(entry.date, locale),
              entry.legacyNumber ? `${entry.transactionCode} (${entry.legacyNumber})` : entry.transactionCode,
              getInventoryTransactionTypeLabel(entry.transactionType, locale),
              entry.source
                ? `${getInventoryTransactionSourceKindLabel(entry.source.kind, locale)}${entry.source.code ? ` ${entry.source.code}` : ""}`
                : "-",
              `${formatQuantity(entry.quantity)} ${getMaterialUnitLabel(entry.unitOfMeasurementSelected, locale)}`,
              entry.signedQuantity == null ? translate("Excluded", "مستبعد") : formatSigned(entry.signedQuantity, factor),
              formatBaseQuantityForDisplay(entry.runningBalance, factor),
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
