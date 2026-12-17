import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getSalesLineKindLabel, type SalesLineKind } from "@/lib/constants/enums/derived/sales-line-kinds";
import {
  getSalesContractsSummarySortLabel,
  resolveSalesContractsSummarySort,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import type { SalesCustomerSales, SalesItemSalesMaterialRow } from "@/types/reports";

function sumBy<T>(rows: T[], pick: (row: T) => number) {
  return rows.reduce((sum, row) => sum + pick(row), 0);
}

export default function SalesCustomerSalesPrintDocument({
  title,
  data,
  startDate,
  endDate,
  sort,
}: {
  title: string;
  data: SalesCustomerSales;
  startDate?: string | null;
  endDate?: string | null;
  sort?: SalesContractsSummarySort;
}) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const currency = translation.currency;
  const { customer, overview } = data;
  const rankingSort = resolveSalesContractsSummarySort(sort ?? data.sort);

  function materialRows(rows: SalesItemSalesMaterialRow[]) {
    return rows.map((row, index) => [
      index + 1,
      row.title,
      row.code,
      formatQuantity(row.totalQuantity),
      row.contractCount,
      formatMoney(row.totalAmount, currency),
      row.unpricedLineCount,
    ]);
  }

  // Quantities mix units for materials and supplied products, so only products sum them.
  function rankingFooter(
    rows: { totalQuantity: number; totalAmount: number; unpricedLineCount: number }[],
    includeQuantity: boolean,
  ) {
    return [
      "",
      translate("Total", "الإجمالي"),
      "",
      includeQuantity ? formatQuantity(sumBy(rows, (row) => row.totalQuantity)) : "-",
      "-",
      formatMoney(sumBy(rows, (row) => row.totalAmount), currency),
      sumBy(rows, (row) => row.unpricedLineCount),
    ];
  }

  function materialHeaders(nameLabel: string) {
    return [
      "#",
      nameLabel,
      translate("Code", "الكود"),
      translate("Quantity", "الكمية"),
      translate("Contract Reviews", "مراجعات العقود"),
      translate(`Amount (${currency})`, `المبلغ (${currency})`),
      translate("Unpriced Lines", "بنود غير مسعّرة"),
    ];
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
        <PrintDetail label={translate("Code", "الكود")} value={customer.code} />
        <PrintDetail
          label={translate("Rankings sorted by", "ترتيب القوائم حسب")}
          value={getSalesContractsSummarySortLabel(rankingSort, translate)}
        />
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
        <PrintDetail label={translate("Not Started", "لم تبدأ")} value={overview.notStartedCount} />
        <PrintDetail label={translate("In Progress", "قيد التنفيذ")} value={overview.inProgressCount} />
        <PrintDetail label={translate("Completed", "مكتمل")} value={overview.completedCount} />
        <PrintDetail
          label={translate(`Completed Amount (${currency})`, `مبلغ المكتمل (${currency})`)}
          value={formatMoney(overview.completedAmount, currency)}
        />
        <PrintDetail label={translate("Cancelled", "ملغي")} value={overview.cancelledCount} />
        <PrintDetail
          label={translate(`Cancelled Amount (${currency})`, `مبلغ الملغي (${currency})`)}
          value={formatMoney(overview.cancelledAmount, currency)}
        />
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
            translate("Total", "الإجمالي"),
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
            translate("Total", "الإجمالي"),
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
          rows={data.contracts.map((row) => [
            row.code,
            formatDate(row.createdAt, locale),
            row.activeLineCount,
            row.totalAmount == null ? translate("Not priced", "غير مسعّر") : formatMoney(row.totalAmount, currency),
          ])}
          footerRow={[
            translate("Total", "الإجمالي"),
            translate(`${data.contracts.length} contract reviews`, `${data.contracts.length} مراجعة عقد`),
            sumBy(data.contracts, (row) => row.activeLineCount),
            formatMoney(sumBy(data.contracts, (row) => row.totalAmount ?? 0), currency),
          ]}
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("MOG Products", "منتجات موج")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={materialHeaders(translate("Product", "المنتج"))}
          rows={data.products.map((row, index) => [
            index + 1,
            row.title,
            row.code,
            formatQuantity(row.totalQuantity),
            row.contractCount,
            formatMoney(row.totalAmount, currency),
            row.unpricedLineCount,
          ])}
          footerRow={data.products.length > 0 ? rankingFooter(data.products, true) : undefined}
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("Supplied Products", "المنتجات الموردة")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={materialHeaders(translate("Supplied Product", "المنتج المورد"))}
          rows={materialRows(data.suppliedProducts)}
          footerRow={data.suppliedProducts.length > 0 ? rankingFooter(data.suppliedProducts, false) : undefined}
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("Materials and Spare Parts", "المواد وقطع الغيار")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={materialHeaders(translate("Material", "المادة"))}
          rows={materialRows(data.materials)}
          footerRow={data.materials.length > 0 ? rankingFooter(data.materials, false) : undefined}
        />
      </section>
    </div>
  );
}
