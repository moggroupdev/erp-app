import { useI18n } from "@/lib/i18n/hooks";
import { PrintAppliedFilters, PrintDetail, PrintSectionHeading, PrintTable, type PrintAppliedFilter } from "../components";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatBaseQuantityForDisplay } from "@/lib/helpers/format-quantity";
import { resolveDisplayUnit } from "@/lib/helpers/unit-conversion";
import { getMaterialTypeLabel } from "@/lib/constants/enums/material-types";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { getStockStatusLabel } from "@/lib/constants/enums/derived/stock-statuses";
import type { MaterialsCurrentQuantityRow } from "@/types/reports";

export default function MaterialsCurrentQuantitiesPrintDocument({
  title,
  rows,
  displayUnits,
  appliedFilters,
}: {
  title: string;
  rows: MaterialsCurrentQuantityRow[];
  displayUnits: Record<string, MaterialUnit>;
  appliedFilters: PrintAppliedFilter[];
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  return (
    <div className="flex flex-col gap-6 text-xs text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Inventory Report", "تقرير المخزون")}
          </p>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-[10px] text-gray-500">
            <span className="font-medium text-gray-600">{translate("Printing date", "تاريخ الطباعة")}:</span> {printedAt}
          </p>
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      <PrintAppliedFilters filters={appliedFilters} />

      <section className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-4">
        <PrintDetail label={translate("Materials", "المواد")} value={String(rows.length)} />
      </section>

      <p className="text-[10px] text-gray-500">
        {translate(
          "Quantities are calculated from each material's opening stock plus its inventory transactions only.",
          "تُحتسب الكميات من الرصيد الافتتاحي لكل مادة مضافاً إليه حركات المخزون الخاصة بها فقط.",
        )}
      </p>

      <section className="flex flex-col gap-2.5">
        <PrintSectionHeading title={translate("Materials on hand", "المواد المتوفرة")} />
        <PrintTable
          wrapHeaders
          tableClassName="text-[9px]"
          headers={[
            translate("Code", "الكود"),
            translate("Material", "المادة"),
            translate("Type", "النوع"),
            translate("Main Category", "الفئة الرئيسية"),
            translate("Subcategory", "الفئة الفرعية"),
            translate("Unit", "الوحدة"),
            translate("Opening", "الافتتاحي"),
            translate("Receipts", "الوارد"),
            translate("Issues", "المنصرف"),
            translate("Returns", "المرتجع"),
            translate("Current", "الرصيد الحالي"),
            translate("Minimum", "حد الطلب"),
            translate("Status", "الحالة"),
          ]}
          columnWidths={["9%", "18%", "8%", "9%", "9%", "7%", "7%", "7%", "7%", "6%", "8%", "6%", "9%"]}
          rows={rows.map((row) => {
            const { unit, factor } = resolveDisplayUnit(displayUnits[row.code], row.unitOfMeasurement, row.unitConversions);
            return [
              row.code,
              row.missingConversionCount > 0 ? `${row.title} *` : row.title,
              getMaterialTypeLabel(row.materialType, locale),
              row.mainCategoryTitle,
              row.subCategoryTitle,
              getMaterialUnitLabel(unit, locale),
              formatBaseQuantityForDisplay(row.openingQuantity, factor),
              formatBaseQuantityForDisplay(row.receiptsQuantity, factor),
              formatBaseQuantityForDisplay(row.issuesQuantity, factor),
              formatBaseQuantityForDisplay(row.returnsQuantity, factor),
              formatBaseQuantityForDisplay(row.currentQuantity, factor),
              row.minimumStock == null ? "-" : formatBaseQuantityForDisplay(row.minimumStock, factor),
              getStockStatusLabel(row.stockStatus, locale),
            ];
          })}
          monoColumnIndexes={[0]}
          emptyLabel={translate("No data available", "لا توجد بيانات")}
        />
        {rows.some((row) => row.missingConversionCount > 0) ? (
          <p className="text-[9px] text-gray-500">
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
