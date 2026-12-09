import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getProductSourceTypeLabel } from "@/lib/constants/enums/product-source-types";
import type { SalesProductHistory } from "@/types/reports";

export default function SalesProductHistoryPrintDocument({
  title,
  data,
  startDate,
  endDate,
}: {
  title: string;
  data: SalesProductHistory;
  startDate?: string | null;
  endDate?: string | null;
}) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const currency = translation.currency;
  const { product, overview } = data;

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
        <PrintDetail label={translate("Product", "المنتج")} value={product.title} />
        <PrintDetail label={translate("Code", "الكود")} value={product.code} />
        <PrintDetail label={translate("Source", "المصدر")} value={getProductSourceTypeLabel(product.sourceType, locale)} />
        {startDate && <PrintDetail label={translate("From", "من")} value={formatDate(startDate, locale)} />}
        {endDate && <PrintDetail label={translate("To", "إلى")} value={formatDate(endDate, locale)} />}
        <PrintDetail label={translate("Lines", "البنود")} value={overview.lineCount} />
        <PrintDetail label={translate("Contract Reviews", "مراجعات العقود")} value={overview.contractCount} />
        <PrintDetail label={translate("Total Quantity", "إجمالي الكمية")} value={formatQuantity(overview.totalQuantity)} />
        <PrintDetail
          label={translate(`Total Amount (${currency})`, `إجمالي المبلغ (${currency})`)}
          value={formatMoney(overview.totalAmount, currency)}
        />
        <PrintDetail label={translate("Unpriced Lines", "بنود غير مسعّرة")} value={overview.unpricedLineCount} />
      </section>

      <section>
        <PrintSectionHeading
          title={translate("Sales History", "سجل المبيعات")}
          titleClassName="mb-1.5 text-xs font-semibold"
        />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={[
            translate("Contract Review", "مراجعة العقد"),
            translate("Date", "التاريخ"),
            translate("Customer", "العميل"),
            translate("Dimension", "الأبعاد"),
            translate("Quantity", "الكمية"),
            translate(`Unit Price (${currency})`, `سعر الوحدة (${currency})`),
            translate(`Amount (${currency})`, `المبلغ (${currency})`),
          ]}
          rows={data.entries.map((row) => [
            row.contractCode,
            formatDate(row.contractCreatedAt, locale),
            row.customerName,
            row.productDimension ? formatDimensionLabelText(row.productDimension) : "-",
            formatQuantity(row.quantity),
            row.unitPrice == null ? translate("Not priced", "غير مسعّر") : formatMoney(row.unitPrice, currency),
            row.amount == null ? "-" : formatMoney(row.amount, currency),
          ])}
        />
      </section>
    </div>
  );
}
