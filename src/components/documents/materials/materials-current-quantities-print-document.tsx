import { useI18n } from "@/lib/i18n/hooks";
import { PrintAppliedFilters, PrintDetail, PrintSectionHeading, PrintTable, type PrintAppliedFilter } from "../components";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatBaseQuantityForDisplay } from "@/lib/helpers/format-quantity";
import { resolveDisplayUnit } from "@/lib/helpers/unit-conversion";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import type { MaterialsCurrentQuantityRow } from "@/types/reports";

export default function MaterialsCurrentQuantitiesPrintDocument({
  title,
  rows,
  displayUnits,
  appliedFilters,
  includeLegacyIssuePermits = false,
}: {
  title: string;
  rows: MaterialsCurrentQuantityRow[];
  displayUnits: Record<string, MaterialUnit>;
  appliedFilters: PrintAppliedFilter[];
  includeLegacyIssuePermits?: boolean;
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  return (
    <div className="flex flex-col gap-4 text-[10px] text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[8px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Inventory Report", "تقرير المخزون")}
          </p>
          <h1 className="text-lg font-semibold">{title}</h1>
          <p className="text-[8px] text-gray-500">
            <span className="font-medium text-gray-600">{translate("Printing date", "تاريخ الطباعة")}:</span> {printedAt}
          </p>
        </div>
        <img src={logoSrc} alt="" width={48} height={48} className="h-[48px] w-[48px] shrink-0 rounded object-contain" />
      </header>

      <PrintAppliedFilters filters={appliedFilters} compact />

      <section className="grid grid-cols-2 gap-x-6 gap-y-2 text-[9px] sm:grid-cols-4">
        <PrintDetail
          label={translate("Materials", "المواد")}
          value={String(rows.length)}
          valueClassName="text-[10px]"
          labelClassName="text-[8px]"
        />
      </section>

      <p className="text-[8px] text-gray-500">
        {includeLegacyIssuePermits
          ? translate(
              "Quantities are calculated from each material's opening stock plus its inventory transactions and its non-cancelled legacy issue permits, which are counted as issues.",
              "تُحتسب الكميات من الرصيد الافتتاحي لكل مادة مضافاً إليه حركات المخزون الخاصة بها وأذونات الصرف المرحلية غير الملغاة، والتي تُحتسب كمنصرف.",
            )
          : translate(
              "Quantities are calculated from each material's opening stock plus its inventory transactions only.",
              "تُحتسب الكميات من الرصيد الافتتاحي لكل مادة مضافاً إليه حركات المخزون الخاصة بها فقط.",
            )}
      </p>

      <section className="flex flex-col gap-2">
        <PrintSectionHeading
          title={translate("Materials on hand", "المواد المتوفرة")}
          titleClassName="text-sm font-semibold"
        />
        <PrintTable
          wrapHeaders
          tableClassName="text-[8px]"
          headerClassName="text-[7.5px]"
          headers={[
            translate("Code", "الكود"),
            translate("Material", "المادة"),
            translate("Main Category", "الفئة الرئيسية"),
            translate("Unit", "الوحدة"),
            translate("Opening", "الافتتاحي"),
            translate("Receipts", "الوارد"),
            translate("Issues", "المنصرف"),
            translate("Returns", "المرتجع"),
            translate("Current", "الرصيد الحالي"),
          ]}
          columnWidths={["11%", "25%", "16%", "8%", "8%", "8%", "8%", "8%", "8%"]}
          rows={rows.map((row) => {
            const { unit, factor } = resolveDisplayUnit(displayUnits[row.code], row.unitOfMeasurement, row.unitConversions);
            return [
              row.code,
              row.missingConversionCount > 0 ? `${row.title} *` : row.title,
              <span key="category" className="font-sans">
                {row.mainCategoryTitle}
              </span>,
              getMaterialUnitLabel(unit, locale),
              formatBaseQuantityForDisplay(row.openingQuantity, factor),
              formatBaseQuantityForDisplay(row.receiptsQuantity, factor),
              formatBaseQuantityForDisplay(row.issuesQuantity, factor),
              formatBaseQuantityForDisplay(row.returnsQuantity, factor),
              <span key="current" className={`font-semibold ${row.currentQuantity < 0 ? "text-clay-700" : ""}`}>
                {formatBaseQuantityForDisplay(row.currentQuantity, factor)}
              </span>,
            ];
          })}
          monoColumnIndexes={[0]}
          emptyLabel={translate("No data available", "لا توجد بيانات")}
        />
        {rows.some((row) => row.missingConversionCount > 0) ? (
          <p className="text-[8px] text-gray-500">
            {translate(
              "* Some movement lines were excluded because the entered unit has no conversion to the base unit.",
              "* استُبعدت بعض بنود الحركة لعدم وجود تحويل من الوحدة المدخلة إلى الوحدة الأساسية.",
            )}
          </p>
        ) : null}
      </section>
    </div>
  );
}
