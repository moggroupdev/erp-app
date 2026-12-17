import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getSalesLineKindLabel, type SalesLineKind } from "@/lib/constants/enums/derived/sales-line-kinds";
import type { SalesCustomerSales, SalesItemSalesMaterialRow, SalesItemSalesProductRow } from "@/types/reports";

type RankingRow = SalesItemSalesProductRow | SalesItemSalesMaterialRow;

type CategoryGroup<T extends RankingRow> = {
  id: string;
  title: string;
  rows: T[];
};

// Shared widths keep the columns aligned across the per-category tables.
const RANKING_COLUMN_WIDTHS = ["5%", "28%", "14%", "12%", "14%", "14%", "13%"];
const CATEGORY_SUMMARY_COLUMN_WIDTHS = ["5%", "45%", "14%", "22%", "14%"];

function sumBy<T>(rows: T[], pick: (row: T) => number) {
  return rows.reduce((sum, row) => sum + pick(row), 0);
}

function groupByMainCategory<T extends RankingRow>(rows: T[]): CategoryGroup<T>[] {
  const groups = new Map<string, CategoryGroup<T>>();

  for (const row of rows) {
    const existing = groups.get(row.mainCategoryId);
    if (existing) {
      existing.rows.push(row);
      continue;
    }
    groups.set(row.mainCategoryId, { id: row.mainCategoryId, title: row.mainCategoryTitle, rows: [row] });
  }

  return Array.from(groups.values());
}

export default function SalesCustomerSalesPrintDocument({
  title,
  data,
  startDate,
  endDate,
}: {
  title: string;
  data: SalesCustomerSales;
  startDate?: string | null;
  endDate?: string | null;
}) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const currency = translation.currency;
  const { customer, overview } = data;
  const totalLabel = translate("Total", "الإجمالي");

  // Quantities only sum for products; materials and supplied products mix units.
  function renderCategorizedSection(sectionTitle: string, nameLabel: string, rows: RankingRow[], sumQuantity: boolean) {
    const groups = groupByMainCategory(rows);

    return (
      <section className="flex flex-col gap-4">
        <PrintSectionHeading title={sectionTitle} />

        {groups.length === 0 ? (
          <p className="text-xs text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
        ) : (
          <>
            {groups.map((group) => (
              <div key={group.id} className="flex flex-col gap-1.5">
                <p className="text-[10px] font-semibold text-gray-700">{group.title}</p>
                <PrintTable
                  emptyLabel={translate("No data available", "لا توجد بيانات")}
                  headers={[
                    "#",
                    nameLabel,
                    translate("Code", "الكود"),
                    translate("Quantity", "الكمية"),
                    translate("Contract Reviews", "مراجعات العقود"),
                    translate(`Amount (${currency})`, `المبلغ (${currency})`),
                    translate("Unpriced Lines", "بنود غير مسعّرة"),
                  ]}
                  columnWidths={RANKING_COLUMN_WIDTHS}
                  monoColumnIndexes={[2]}
                  rows={group.rows.map((row, index) => [
                    index + 1,
                    row.title,
                    row.code,
                    formatQuantity(row.totalQuantity),
                    row.contractCount,
                    formatMoney(row.totalAmount, currency),
                    row.unpricedLineCount,
                  ])}
                  footerRow={[
                    "",
                    `${totalLabel} (${group.title})`,
                    "",
                    sumQuantity ? formatQuantity(sumBy(group.rows, (row) => row.totalQuantity)) : "-",
                    "-",
                    formatMoney(sumBy(group.rows, (row) => row.totalAmount), currency),
                    sumBy(group.rows, (row) => row.unpricedLineCount),
                  ]}
                />
              </div>
            ))}

            {groups.length > 1 && (
              <div className="flex flex-col gap-1.5">
                <p className="text-[10px] font-semibold text-gray-700">{translate("All categories", "كل الفئات")}</p>
                <PrintTable
                  emptyLabel={translate("No data available", "لا توجد بيانات")}
                  headers={[
                    "#",
                    translate("Category", "الفئة"),
                    translate("Items", "الأصناف"),
                    translate(`Amount (${currency})`, `المبلغ (${currency})`),
                    translate("Unpriced Lines", "بنود غير مسعّرة"),
                  ]}
                  columnWidths={CATEGORY_SUMMARY_COLUMN_WIDTHS}
                  rows={groups.map((group, index) => [
                    index + 1,
                    group.title,
                    group.rows.length,
                    formatMoney(sumBy(group.rows, (row) => row.totalAmount), currency),
                    sumBy(group.rows, (row) => row.unpricedLineCount),
                  ])}
                  footerRow={[
                    "",
                    totalLabel,
                    rows.length,
                    formatMoney(sumBy(rows, (row) => row.totalAmount), currency),
                    sumBy(rows, (row) => row.unpricedLineCount),
                  ]}
                />
              </div>
            )}
          </>
        )}
      </section>
    );
  }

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
        <PrintDetail label={translate("Customer", "العميل")} value={customer.name} />
        {startDate && <PrintDetail label={translate("From", "من")} value={formatDate(startDate, locale)} />}
        {endDate && <PrintDetail label={translate("To", "إلى")} value={formatDate(endDate, locale)} />}
        <PrintDetail label={translate("Contract Reviews", "مراجعات العقود")} value={overview.contractCount} />
        <PrintDetail
          label={translate(`Total Amount (${currency})`, `إجمالي المبلغ (${currency})`)}
          value={formatMoney(overview.totalAmount, currency)}
        />
        <PrintDetail
          label={translate(`Average Amount (${currency})`, `متوسط المبلغ (${currency})`)}
          value={formatMoney(overview.avgAmount, currency)}
        />
        <PrintDetail label={translate("Priced", "مسعّر")} value={overview.pricedCount} />
        <PrintDetail label={translate("Unpriced", "غير مسعّر")} value={overview.unpricedCount} />
        <PrintDetail label={translate("Open", "مفتوح")} value={overview.openCount} />
        <PrintDetail
          label={translate(`Completed Amount (${currency})`, `مبلغ المكتمل (${currency})`)}
          value={formatMoney(overview.completedAmount, currency)}
        />
        {overview.cancelledCount > 0 && (
          <>
            <PrintDetail label={translate("Cancelled", "ملغي")} value={overview.cancelledCount} />
            <PrintDetail
              label={translate(`Cancelled Amount (${currency})`, `مبلغ الملغي (${currency})`)}
              value={formatMoney(overview.cancelledAmount, currency)}
            />
          </>
        )}
        <PrintDetail label={translate("Active Lines", "البنود النشطة")} value={overview.activeLineCount} />
        <PrintDetail label={translate("Unpriced Lines", "بنود غير مسعّرة")} value={overview.unpricedLineCount} />
      </section>

      <section>
        <PrintSectionHeading title={translate("Monthly Trend", "الاتجاه الشهري")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={[
            translate("Month", "الشهر"),
            translate("Contract Reviews", "مراجعات العقود"),
            translate(`Amount (${currency})`, `المبلغ (${currency})`),
          ]}
          rows={data.byMonth.map((row) => [row.month, row.contractCount, formatMoney(row.totalAmount, currency)])}
          footerRow={[
            totalLabel,
            sumBy(data.byMonth, (row) => row.contractCount),
            formatMoney(sumBy(data.byMonth, (row) => row.totalAmount), currency),
          ]}
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("By Line Kind", "حسب نوع البند")} />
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
          rows={data.byLineKind.map((row) => [
            getSalesLineKindLabel(row.kind as SalesLineKind, locale),
            formatQuantity(row.totalQuantity),
            row.lineCount,
            row.contractCount,
            formatMoney(row.totalAmount, currency),
            row.unpricedLineCount,
          ])}
          footerRow={[
            totalLabel,
            "-",
            sumBy(data.byLineKind, (row) => row.lineCount),
            "-",
            formatMoney(sumBy(data.byLineKind, (row) => row.totalAmount), currency),
            sumBy(data.byLineKind, (row) => row.unpricedLineCount),
          ]}
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("Contract Reviews", "مراجعات العقود")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={[
            translate("Contract Review", "مراجعة العقد"),
            translate("Date", "التاريخ"),
            translate("Lines", "البنود"),
            translate(`Amount (${currency})`, `المبلغ (${currency})`),
          ]}
          monoColumnIndexes={[0]}
          rows={data.contracts.map((row) => [
            row.code,
            formatDate(row.createdAt, locale),
            row.activeLineCount,
            row.totalAmount == null ? translate("Not priced", "غير مسعّر") : formatMoney(row.totalAmount, currency),
          ])}
          footerRow={[
            totalLabel,
            translate(`${data.contracts.length} contract reviews`, `${data.contracts.length} مراجعة عقد`),
            sumBy(data.contracts, (row) => row.activeLineCount),
            formatMoney(sumBy(data.contracts, (row) => row.totalAmount ?? 0), currency),
          ]}
        />
      </section>

      {renderCategorizedSection(
        translate("MOG Products", "منتجات موج"),
        translate("Product", "المنتج"),
        data.products,
        true,
      )}

      {renderCategorizedSection(
        translate("Supplied Products", "المنتجات الموردة"),
        translate("Supplied Product", "المنتج المورد"),
        data.suppliedProducts,
        false,
      )}

      {renderCategorizedSection(
        translate("Materials and Spare Parts", "المواد وقطع الغيار"),
        translate("Material", "المادة"),
        data.materials,
        false,
      )}
    </div>
  );
}
