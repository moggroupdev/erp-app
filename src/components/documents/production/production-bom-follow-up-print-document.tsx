import { useI18n } from "@/lib/i18n/hooks";
import { PrintAppliedFilters, PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { getProductBomStatusLabel } from "@/lib/constants/enums/product-bom-status";
import type {
  ProductionBomFollowUpByCategory,
  ProductionBomFollowUpDimension,
  ProductionBomFollowUpOverview,
} from "@/types/reports";
import type { PrintAppliedFilter } from "../components/print-applied-filters";

export default function ProductionBomFollowUpPrintDocument({
  title,
  overview,
  byCategory,
  dimensions,
  appliedFilters,
}: {
  title: string;
  overview: ProductionBomFollowUpOverview;
  byCategory: ProductionBomFollowUpByCategory[];
  dimensions: ProductionBomFollowUpDimension[];
  appliedFilters: PrintAppliedFilter[];
}) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const unit = translation.productDimensionUnit;

  return (
    <div className="flex flex-col gap-8 text-xs text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Production Report", "تقرير الإنتاج")}
          </p>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-[10px] text-gray-500">
            <span className="font-medium text-gray-600">{translate("Printing date", "تاريخ الطباعة")}:</span> {printedAt}
          </p>
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      <PrintAppliedFilters filters={appliedFilters} />

      <section className="flex flex-col gap-2.5">
        <PrintSectionHeading
          title={translate("Overview", "نظرة عامة")}
          subtitle={translate(
            "BOM readiness summary for the filtered manufactured dimensions.",
            "ملخص جاهزية قوائم المواد للأبعاد المصنّعة ضمن التصفية.",
          )}
        />
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          <PrintDetail label={translate("Total dimensions", "إجمالي الأبعاد")} value={String(overview.totalDimensions)} />
          <PrintDetail label={translate("Draft", "مسودة")} value={String(overview.draftCount)} />
          <PrintDetail label={translate("In Review", "قيد المراجعة")} value={String(overview.inReviewCount)} />
          <PrintDetail label={translate("Ready", "جاهز")} value={String(overview.readyCount)} />
          <PrintDetail label={translate("Ready percent", "نسبة الجاهز")} value={`${overview.readyPercent}%`} />
          <PrintDetail label={translate("Empty BOMs", "قوائم فارغة")} value={String(overview.emptyBomCount)} />
          <PrintDetail label={translate("Standard", "نمطي")} value={String(overview.standardCount)} />
          <PrintDetail label={translate("Non-standard", "غير نمطي")} value={String(overview.nonStandardCount)} />
        </div>
      </section>

      <hr className="border-gray-300" />

      <section className="flex flex-col gap-2.5">
        <PrintSectionHeading
          title={translate("Status by main category", "الحالة حسب الفئة الرئيسية")}
          subtitle={translate(
            "BOM readiness by product family, with product and dimension counts.",
            "جاهزية قوائم المواد حسب عائلة المنتج، مع عدد المنتجات والأبعاد.",
          )}
        />
        <PrintTable
          headers={[
            translate("Main category", "الفئة الرئيسية"),
            translate("Draft", "مسودة"),
            translate("In Review", "قيد المراجعة"),
            translate("Ready", "جاهز"),
            translate("Products", "المنتجات"),
            translate("Dimensions", "الأبعاد"),
          ]}
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          rows={byCategory.map((row) => [
            row.mainCategoryTitle,
            String(row.draftCount),
            String(row.inReviewCount),
            String(row.readyCount),
            String(row.productCount),
            String(row.dimensionCount),
          ])}
        />
      </section>

      <hr className="border-gray-300" />

      <section className="flex flex-col gap-2.5">
        <PrintSectionHeading
          title={translate("Dimensions", "الأبعاد")}
          subtitle={translate(
            "Full list of manufactured dimensions. Discontinued BOM lines are excluded.",
            "القائمة الكاملة للأبعاد المصنّعة. البنود المتوقفة في قوائم المواد مستبعدة.",
          )}
        />
        <PrintTable
          tableClassName="text-[9px]"
          headers={[
            "#",
            translate("Code", "الكود"),
            translate("Product", "المنتج"),
            translate("Category", "الفئة"),
            translate("Dimension", "المقاس"),
            translate("Standard", "نمطي"),
            translate("BOM Status", "حالة قائمة المواد"),
            translate("Active lines", "بنود فعّالة"),
            translate("Departments", "أقسام الإنتاج"),
          ]}
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          monoColumnIndexes={[1]}
          noWrapIndexes={[0, 1, 4, 5, 6, 7, 8]}
          rows={dimensions.map((row, index) => [
            String(index + 1),
            row.productCode,
            row.productTitle,
            `${row.mainCategoryTitle} / ${row.subCategoryTitle}`,
            formatDimensionLabelText(row, unit),
            row.isStandard ? translate("Yes", "نعم") : translate("No", "لا"),
            getProductBomStatusLabel(row.bomStatus, locale),
            String(row.activeLineCount),
            String(row.coveredDepartmentCount),
          ])}
        />
      </section>
    </div>
  );
}
