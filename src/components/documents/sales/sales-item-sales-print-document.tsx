import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getSalesLineKindLabel, type SalesLineKind } from "@/lib/constants/enums/derived/sales-line-kinds";
import {
  getSalesContractsSummarySortLabel,
  resolveSalesContractsSummarySort,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import {
  getSalesItemSalesScopeLabel,
  resolveSalesItemSalesScope,
} from "@/lib/constants/enums/derived/sales-item-sales-scope";
import type { SalesItemSales, SalesItemSalesProductRow } from "@/types/reports";
import {
  buildItemSalesCategoryGroups,
  resolveItemSalesCategoriesSort,
  type ItemSalesCategoriesSort,
} from "@/app/[locale]/(inner)/reports/sales/item-sales/components/sort";

export default function SalesItemSalesPrintDocument({
  title,
  data,
  sort,
  categoriesSort,
}: {
  title: string;
  data: SalesItemSales;
  sort?: SalesContractsSummarySort;
  categoriesSort?: ItemSalesCategoriesSort;
}) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const currency = translation.currency;
  const rankingSort = resolveSalesContractsSummarySort(sort ?? data.sort);
  const scope = resolveSalesItemSalesScope(data.scope);
  const categorySort = resolveItemSalesCategoriesSort(categoriesSort);
  const showProducts = scope === "all" || scope === "product";
  const showSupplied = scope === "all" || scope === "supplied_product";
  const showMaterials = scope === "all" || scope === "material";
  const totalCategoryAmount = data.byMainCategory.reduce((sum, row) => sum + row.totalAmount, 0);
  const percentageFormatter = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function formatPercent(value: number, ofTotal: number) {
    return `${percentageFormatter.format(ofTotal === 0 ? 0 : (value / ofTotal) * 100)}%`;
  }

  const categoryGroups = useMemo(
    () => buildItemSalesCategoryGroups(data.byMainCategory, data.bySubCategory, categorySort),
    [data.byMainCategory, data.bySubCategory, categorySort],
  );

  const productGroups = useMemo(() => {
    const byId = new Map<
      string,
      { mainCategoryId: string; mainCategoryTitle: string; products: SalesItemSalesProductRow[] }
    >();

    for (const row of data.products) {
      const existing = byId.get(row.mainCategoryId);
      if (existing) {
        existing.products.push(row);
        continue;
      }

      byId.set(row.mainCategoryId, {
        mainCategoryId: row.mainCategoryId,
        mainCategoryTitle: row.mainCategoryTitle,
        products: [row],
      });
    }

    return Array.from(byId.values());
  }, [data.products]);

  return (
    <div className="flex flex-col gap-5 text-xs text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Sales Report", "تقرير المبيعات")}
          </p>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-[10px] text-gray-500">{printedAt}</p>
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      <section className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-3">
        <PrintDetail
          label={translate("Rankings sorted by", "ترتيب القوائم حسب")}
          value={getSalesContractsSummarySortLabel(rankingSort, translate)}
        />
        <PrintDetail label={translate("Item kind", "نوع الصنف")} value={getSalesItemSalesScopeLabel(scope, locale)} />
      </section>

      <section>
        <PrintSectionHeading title={translate("By Kind", "حسب النوع")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={[
            translate("Kind", "النوع"),
            translate("Quantity", "الكمية"),
            translate("Lines", "البنود"),
            translate("Contract Reviews", "مراجعات العقود"),
            translate(`Amount (${currency})`, `المبلغ (${currency})`),
            translate("Unpriced Lines", "بنود غير مسعّرة"),
          ]}
          rows={data.byKind.map((row) => [
            getSalesLineKindLabel(row.kind as SalesLineKind, locale),
            formatQuantity(row.totalQuantity),
            row.lineCount,
            row.contractCount,
            formatMoney(row.totalAmount, currency),
            row.unpricedLineCount,
          ])}
        />
      </section>

      {showProducts &&
        categoryGroups.map(({ main, subs }) => (
          <section key={main.mainCategoryId}>
            <PrintSectionHeading
              title={`${translate("Sales by Category", "المبيعات حسب الفئة")} - ${main.mainCategoryTitle}`}
            />
            <PrintTable
              emptyLabel={translate("No subcategories", "لا توجد فئات فرعية")}
              headers={[
                "#",
                translate("Subcategory", "الفئة الفرعية"),
                translate("Products", "المنتجات"),
                translate("Quantity", "الكمية"),
                translate(`Amount (${currency})`, `المبلغ (${currency})`),
                translate("% of category", "النسبة من الفئة"),
                translate("% of total", "النسبة من الإجمالي"),
              ]}
              rows={[
                ...subs.map((sub, index) => [
                  index + 1,
                  sub.subCategoryTitle,
                  sub.productCount,
                  formatQuantity(sub.totalQuantity),
                  formatMoney(sub.totalAmount, currency),
                  formatPercent(sub.totalAmount, main.totalAmount),
                  formatPercent(sub.totalAmount, totalCategoryAmount),
                ]),
                [
                  "",
                  `${translate("Total", "الإجمالي")} (${main.mainCategoryTitle})`,
                  main.productCount,
                  formatQuantity(main.totalQuantity),
                  formatMoney(main.totalAmount, currency),
                  `${percentageFormatter.format(100)}%`,
                  formatPercent(main.totalAmount, totalCategoryAmount),
                ],
              ]}
            />
          </section>
        ))}

      {showProducts &&
        productGroups.map((group) => (
          <section key={group.mainCategoryId}>
            <PrintSectionHeading title={`${translate("MOG Products", "منتجات موج")} - ${group.mainCategoryTitle}`} />
            <PrintTable
              emptyLabel={translate("No data available", "لا توجد بيانات")}
              headers={[
                "#",
                translate("Product", "المنتج"),
                translate("Code", "الكود"),
                translate("Quantity", "الكمية"),
                translate("Contract Reviews", "مراجعات العقود"),
                translate(`Amount (${currency})`, `المبلغ (${currency})`),
                translate("Unpriced Lines", "بنود غير مسعّرة"),
              ]}
              rows={group.products.map((row, index) => [
                index + 1,
                row.title,
                row.code,
                formatQuantity(row.totalQuantity),
                row.contractCount,
                formatMoney(row.totalAmount, currency),
                row.unpricedLineCount,
              ])}
            />
          </section>
        ))}

      {showSupplied && (
        <section>
          <PrintSectionHeading title={translate("Supplied Products", "المنتجات الموردة")} />
          <PrintTable
            emptyLabel={translate("No data available", "لا توجد بيانات")}
            headers={[
              "#",
              translate("Supplied Product", "المنتج المورد"),
              translate("Code", "الكود"),
              translate("Quantity", "الكمية"),
              translate("Contract Reviews", "مراجعات العقود"),
              translate(`Amount (${currency})`, `المبلغ (${currency})`),
              translate("Unpriced Lines", "بنود غير مسعّرة"),
            ]}
            rows={data.suppliedProducts.map((row, index) => [
              index + 1,
              row.title,
              row.code,
              formatQuantity(row.totalQuantity),
              row.contractCount,
              formatMoney(row.totalAmount, currency),
              row.unpricedLineCount,
            ])}
          />
        </section>
      )}

      {showMaterials && (
        <section>
          <PrintSectionHeading title={translate("Materials and Spare Parts", "المواد وقطع الغيار")} />
          <PrintTable
            emptyLabel={translate("No data available", "لا توجد بيانات")}
            headers={[
              "#",
              translate("Material", "المادة"),
              translate("Code", "الكود"),
              translate("Quantity", "الكمية"),
              translate("Contract Reviews", "مراجعات العقود"),
              translate(`Amount (${currency})`, `المبلغ (${currency})`),
              translate("Unpriced Lines", "بنود غير مسعّرة"),
            ]}
            rows={data.materials.map((row, index) => [
              index + 1,
              row.title,
              row.code,
              formatQuantity(row.totalQuantity),
              row.contractCount,
              formatMoney(row.totalAmount, currency),
              row.unpricedLineCount,
            ])}
          />
        </section>
      )}
    </div>
  );
}