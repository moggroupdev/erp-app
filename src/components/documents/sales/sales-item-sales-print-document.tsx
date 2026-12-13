import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/hooks";
import { PrintAppliedFilters, PrintSectionHeading, PrintTable, type PrintAppliedFilter } from "../components";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getSalesLineKindLabel, type SalesLineKind } from "@/lib/constants/enums/derived/sales-line-kinds";
import {
  resolveSalesContractsSummarySort,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import { resolveSalesItemSalesScope } from "@/lib/constants/enums/derived/sales-item-sales-scope";
import type { SalesItemSales, SalesItemSalesProductRow } from "@/types/reports";
import { buildItemSalesCategoryGroups } from "@/app/[locale]/(inner)/reports/sales/item-sales/components/sort";

const TABLE_HEADING_CLASS = "text-xs font-semibold";
const TABLE_HEADING_WRAP_CLASS = "mb-1.5";

/** Shared across every category table so columns align between categories. */
const CATEGORY_COLUMN_WIDTHS = ["5%", "26%", "11%", "13%", "15%", "15%", "15%"];

/** Shared across MOG product / supplied / materials item tables. */
const ITEM_COLUMN_WIDTHS = ["4%", "38%", "10%", "10%", "12%", "14%", "12%"];

function PrintSectionBand({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="break-inside-avoid bg-gray-100 px-3 py-2.5 text-center">
      <h2 className="text-sm font-semibold tracking-wide text-gray-800">{title}</h2>
      {subtitle && <p className="mt-0.5 text-[10px] leading-snug text-gray-500">{subtitle}</p>}
    </div>
  );
}

export default function SalesItemSalesPrintDocument({
  title,
  data,
  sort,
  appliedFilters = [],
}: {
  title: string;
  data: SalesItemSales;
  sort?: SalesContractsSummarySort;
  appliedFilters?: PrintAppliedFilter[];
}) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const currency = translation.currency;
  const scope = resolveSalesItemSalesScope(data.scope);
  const rankingSort = resolveSalesContractsSummarySort(sort ?? data.sort);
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
    () => buildItemSalesCategoryGroups(data.byMainCategory, data.bySubCategory, rankingSort),
    [data.byMainCategory, data.bySubCategory, rankingSort],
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

      <PrintAppliedFilters filters={appliedFilters} hideHeading />

      <section>
        <PrintSectionHeading
          title={translate("Sales by Type", "المبيعات حسب النوع")}
          subtitle={translate(
            "Overall sales totals for MOG products, supplied products, and materials.",
            "إجمالي المبيعات لمنتجات موج والمنتجات الموردة والمواد.",
          )}
          titleClassName={TABLE_HEADING_CLASS}
          className={TABLE_HEADING_WRAP_CLASS}
        />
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

      {showProducts && categoryGroups.length > 0 && (
        <section className="flex flex-col gap-4">
          <PrintSectionBand
            title={translate("Sales by Category", "المبيعات حسب الفئة")}
            subtitle={translate(
              "How MOG product sales are distributed across categories and subcategories.",
              "توزيع مبيعات منتجات موج على الفئات والفئات الفرعية.",
            )}
          />
          {categoryGroups.map(({ main, subs }) => (
            <div key={main.mainCategoryId} className="break-inside-avoid">
              <PrintSectionHeading
                title={main.mainCategoryTitle}
                subtitle={translate(
                  `Includes ${subs.length} ${subs.length === 1 ? "subcategory" : "subcategories"}`,
                  `يشمل ${subs.length} فئة فرعية`,
                )}
                titleClassName={TABLE_HEADING_CLASS}
                className={TABLE_HEADING_WRAP_CLASS}
              />
              <PrintTable
                emptyLabel={translate("No subcategories", "لا توجد فئات فرعية")}
                columnWidths={CATEGORY_COLUMN_WIDTHS}
                headers={[
                  "#",
                  translate("Subcategory", "الفئة الفرعية"),
                  translate("Products", "المنتجات"),
                  translate("Quantity", "الكمية"),
                  translate(`Amount (${currency})`, `المبلغ (${currency})`),
                  translate("% of category", "النسبة من الفئة"),
                  translate("% of total", "النسبة من الإجمالي"),
                ]}
                rows={subs.map((sub, index) => [
                  index + 1,
                  sub.subCategoryTitle,
                  sub.productCount,
                  formatQuantity(sub.totalQuantity),
                  formatMoney(sub.totalAmount, currency),
                  formatPercent(sub.totalAmount, main.totalAmount),
                  formatPercent(sub.totalAmount, totalCategoryAmount),
                ])}
                footerRow={[
                  "",
                  `${translate("Total", "الإجمالي")} (${main.mainCategoryTitle})`,
                  main.productCount,
                  formatQuantity(main.totalQuantity),
                  formatMoney(main.totalAmount, currency),
                  `${percentageFormatter.format(100)}%`,
                  formatPercent(main.totalAmount, totalCategoryAmount),
                ]}
              />
            </div>
          ))}
        </section>
      )}

      {showProducts && productGroups.length > 0 && (
        <section className="flex flex-col gap-4">
          <PrintSectionBand
            title={translate("MOG Products", "منتجات موج")}
            subtitle={translate(
              "Product sales listed by category, from highest to lowest based on the selected ranking.",
              "مبيعات المنتجات حسب الفئة، مرتبة من الأعلى إلى الأقل وفق معيار الترتيب المختار.",
            )}
          />
          {productGroups.map((group) => (
            <div key={group.mainCategoryId} className="break-inside-avoid">
              <PrintSectionHeading
                title={group.mainCategoryTitle}
                subtitle={translate(
                  `${group.products.length} ${group.products.length === 1 ? "product" : "products"} in this category`,
                  `${group.products.length} منتج في هذه الفئة`,
                )}
                titleClassName={TABLE_HEADING_CLASS}
                className={TABLE_HEADING_WRAP_CLASS}
              />
              <PrintTable
                emptyLabel={translate("No data available", "لا توجد بيانات")}
                columnWidths={ITEM_COLUMN_WIDTHS}
                monoColumnIndexes={[2]}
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
            </div>
          ))}
        </section>
      )}

      {showSupplied && (
        <section>
          <PrintSectionHeading
            title={translate("Supplied Products", "المنتجات الموردة")}
            subtitle={translate(
              "Sales of supplied products, ordered by the selected ranking.",
              "مبيعات المنتجات الموردة، مرتبة وفق معيار الترتيب المختار.",
            )}
            titleClassName={TABLE_HEADING_CLASS}
            className={TABLE_HEADING_WRAP_CLASS}
          />
          <PrintTable
            emptyLabel={translate("No data available", "لا توجد بيانات")}
            columnWidths={ITEM_COLUMN_WIDTHS}
            monoColumnIndexes={[2]}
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
          <PrintSectionHeading
            title={translate("Materials and Spare Parts", "المواد وقطع الغيار")}
            subtitle={translate(
              "Sales of materials and spare parts, ordered by the selected ranking.",
              "مبيعات المواد وقطع الغيار، مرتبة وفق معيار الترتيب المختار.",
            )}
            titleClassName={TABLE_HEADING_CLASS}
            className={TABLE_HEADING_WRAP_CLASS}
          />
          <PrintTable
            emptyLabel={translate("No data available", "لا توجد بيانات")}
            columnWidths={ITEM_COLUMN_WIDTHS}
            monoColumnIndexes={[2]}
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
