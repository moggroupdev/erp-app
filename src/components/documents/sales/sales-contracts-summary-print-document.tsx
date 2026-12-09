import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import type { SalesContractsSummary, SalesContractsSummaryOrigin } from "@/types/reports";

function originLabel(origin: SalesContractsSummaryOrigin, translate: (en: string, ar: string) => string) {
  switch (origin) {
    case "offer":
      return translate("Offer", "عرض سعر");
    case "preview":
      return translate("Preview", "معاينة");
    case "inquiry_only":
      return translate("Inquiry only", "استفسار فقط");
    case "legacy":
      return translate("Legacy", "مرحلية");
    default:
      return origin;
  }
}

export default function SalesContractsSummaryPrintDocument({ title, data }: { title: string; data: SalesContractsSummary }) {
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);
  const { overview } = data;
  const currency = translation.currency;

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
        <PrintDetail label={translate("Total Contract Reviews", "إجمالي مراجعات العقود")} value={overview.contractCount} />
        <PrintDetail
          label={translate(`Total Amount (${currency})`, `إجمالي المبلغ (${currency})`)}
          value={formatMoney(overview.totalAmount, currency)}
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
        <PrintDetail label={translate("ERP-native", "من النظام")} value={overview.erpNativeCount} />
        <PrintDetail label={translate("Legacy", "مرحلية")} value={overview.legacyCount} />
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
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("By Origin", "حسب الأصل")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={[
            translate("Origin", "الأصل"),
            translate("Contract Reviews", "مراجعات العقود"),
            translate(`Amount (${currency})`, `المبلغ (${currency})`),
            translate("Unpriced", "غير مسعّر"),
          ]}
          rows={data.byOrigin.map((row) => [
            originLabel(row.origin, translate),
            row.contractCount,
            formatMoney(row.totalAmount, currency),
            row.unpricedCount,
          ])}
        />
      </section>

      <section>
        <PrintSectionHeading title={translate("Top Customers", "أعلى العملاء")} />
        <PrintTable
          emptyLabel={translate("No data available", "لا توجد بيانات")}
          headers={[
            "#",
            translate("Customer", "العميل"),
            translate("Contract Reviews", "مراجعات العقود"),
            translate(`Amount (${currency})`, `المبلغ (${currency})`),
            translate("Unpriced", "غير مسعّر"),
          ]}
          rows={data.topCustomers.map((row, index) => [
            index + 1,
            row.customerName,
            row.contractCount,
            formatMoney(row.totalAmount, currency),
            row.unpricedCount,
          ])}
        />
      </section>
    </div>
  );
}
