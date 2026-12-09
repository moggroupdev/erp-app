import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import {
  getSalesItemSalesKindLabel,
  type SalesItemSalesKind,
} from "@/lib/constants/enums/derived/sales-item-sales-kinds";
import {
  getSalesContractsSummarySortLabel,
  resolveSalesContractsSummarySort,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import type { SalesItemSales } from "@/types/reports";

export default function SalesItemSalesPrintDocument({
  title,
  data,
  sort,
}: {
  title: string;
  data: SalesItemSales;
  sort?: SalesContractsSummarySort;
}) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const currency = translation.currency;
  const rankingSort = resolveSalesContractsSummarySort(sort ?? data.sort);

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
            getSalesItemSalesKindLabel(row.kind as SalesItemSalesKind, locale),
            formatQuantity(row.totalQuantity),
            row.lineCount,
            row.contractCount,
            formatMoney(row.totalAmount, currency),
            row.unpricedLineCount,
          ])}
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("MOG Products", "منتجات موج")} />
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
          rows={data.products.map((row, index) => [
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

      <section>
        <PrintSectionHeading title={translate("Spare Parts", "قطع الغيار")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={[
            "#",
            translate("Spare Part", "قطعة الغيار"),
            translate("Code", "الكود"),
            translate("Quantity", "الكمية"),
            translate("Contract Reviews", "مراجعات العقود"),
            translate(`Amount (${currency})`, `المبلغ (${currency})`),
            translate("Unpriced Lines", "بنود غير مسعّرة"),
          ]}
          rows={data.spareParts.map((row, index) => [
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

      <section>
        <PrintSectionHeading title={translate("Materials", "المواد")} />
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
    </div>
  );
}
