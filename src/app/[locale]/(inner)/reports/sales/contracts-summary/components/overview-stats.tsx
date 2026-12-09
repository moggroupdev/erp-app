"use client";

import {
  Ban,
  CheckCircle,
  CircleHelp,
  ClipboardList,
  Clock,
  Factory,
  Layers,
  MapPin,
  Percent,
  StickyNote,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import type { SalesContractsSummaryOverview } from "@/types/reports";
import { reportTheme } from "../../components/report-theme";

export default function OverviewStats({ overview }: { overview: SalesContractsSummaryOverview }) {
  const { translate, translation } = useI18n();
  const currency = translation.currency;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <KpiCard
        label={translate("Total Contract Reviews", "إجمالي مراجعات العقود")}
        value={overview.contractCount}
        hint={translate(
          `${overview.erpNativeCount} ERP-native, ${overview.legacyCount} legacy.`,
          `${overview.erpNativeCount} من النظام، ${overview.legacyCount} مرحلية.`,
        )}
        icon={<ClipboardList size={20} />}
        valueClassName={reportTheme.kpi.value}
      />
      <KpiCard
        label={translate("Total Amount", "إجمالي المبلغ")}
        value={formatMoney(overview.totalAmount, currency)}
        hint={translate(
          `Sum of priced contract reviews (${overview.pricedCount}).`,
          `مجموع مراجعات العقود المسعّرة (${overview.pricedCount}).`,
        )}
        icon={<Wallet size={20} />}
        valueClassName={reportTheme.kpi.value}
      />
      <KpiCard
        label={translate("Average Amount", "متوسط المبلغ")}
        value={formatMoney(overview.avgAmount, currency)}
        hint={translate("Among priced contract reviews only.", "لمراجعات العقود المسعّرة فقط.")}
        icon={<TrendingUp size={20} />}
        valueClassName={reportTheme.kpi.info}
      />
      <KpiCard
        label={translate("Open", "مفتوح")}
        value={overview.openCount}
        hint={translate(
          `${overview.notStartedCount} not started, ${overview.inProgressCount} in progress.`,
          `${overview.notStartedCount} لم تبدأ، ${overview.inProgressCount} قيد التنفيذ.`,
        )}
        icon={<Clock size={20} />}
        valueClassName={reportTheme.kpi.warning}
      />
      <KpiCard
        label={translate("Completed", "مكتمل")}
        value={overview.completedCount}
        hint={formatMoney(overview.completedAmount, currency)}
        icon={<CheckCircle size={20} />}
        valueClassName={reportTheme.kpi.positive}
      />
      <KpiCard
        label={translate("Cancelled", "ملغي")}
        value={overview.cancelledCount}
        hint={formatMoney(overview.cancelledAmount, currency)}
        icon={<Ban size={20} />}
        valueClassName={reportTheme.kpi.negative}
      />
      <KpiCard
        label={translate("Unpriced", "غير مسعّر")}
        value={overview.unpricedCount}
        hint={translate("Contract reviews with no total amount yet.", "مراجعات عقود بلا إجمالي مبلغ بعد.")}
        icon={<CircleHelp size={20} />}
        valueClassName={overview.unpricedCount > 0 ? reportTheme.kpi.warning : reportTheme.kpi.neutral}
      />
      <KpiCard
        label={translate("Customers", "العملاء")}
        value={overview.distinctCustomerCount}
        hint={translate("Distinct customers in this period.", "عملاء مميزون في هذه الفترة.")}
        icon={<Users size={20} />}
      />
      <KpiCard
        label={translate("Active Lines", "البنود النشطة")}
        value={overview.activeLineCount}
        hint={translate(
          `${overview.productLineCount} product, ${overview.materialLineCount} material. ${overview.cancelledLineCount} cancelled.`,
          `${overview.productLineCount} منتج، ${overview.materialLineCount} مادة. ${overview.cancelledLineCount} ملغاة.`,
        )}
        icon={<Layers size={20} />}
        valueClassName={reportTheme.kpi.info}
      />
      <KpiCard
        label={translate("Unpriced Lines", "بنود غير مسعّرة")}
        value={overview.unpricedLineCount}
        hint={translate("Active lines with no unit price.", "بنود نشطة بلا سعر وحدة.")}
        icon={<CircleHelp size={20} />}
        valueClassName={overview.unpricedLineCount > 0 ? reportTheme.kpi.warning : reportTheme.kpi.neutral}
      />
      <KpiCard
        label={translate("With Discount", "بخصم")}
        value={overview.withDiscountCount}
        hint={translate("Contract reviews with a discount percentage.", "مراجعات عقود بنسبة خصم.")}
        icon={<Percent size={20} />}
      />
      <KpiCard
        label={translate("With Notes", "بملاحظات")}
        value={overview.withNotesCount}
        hint={translate("Contract reviews with non-empty notes.", "مراجعات عقود بملاحظات غير فارغة.")}
        icon={<StickyNote size={20} />}
      />
      <KpiCard
        label={translate("Factory Fulfillment", "تنفيذ بالمصنع")}
        value={overview.factoryFulfillmentCount}
        hint={translate(
          `${overview.deliveryAddressCount} with delivery address.`,
          `${overview.deliveryAddressCount} بعنوان تسليم.`,
        )}
        icon={<Factory size={20} />}
      />
      <KpiCard
        label={translate("With Delivery Time", "بموعد تسليم")}
        value={overview.withDeliveryTimeCount}
        hint={translate("Contract reviews with an estimated delivery time.", "مراجعات عقود بموعد تسليم تقديري.")}
        icon={<MapPin size={20} />}
      />
      <KpiCard
        label={translate("Work Order Started", "بدأ أمر الشغل")}
        value={overview.startedCount}
        hint={translate("Contract reviews with a work-order start date.", "مراجعات عقود بتاريخ بداية أمر شغل.")}
        icon={<Clock size={20} />}
        valueClassName={reportTheme.kpi.positive}
      />
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon,
  valueClassName = reportTheme.kpi.neutral,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-white p-5 sm:p-6">
      <div className="absolute -end-3 -top-3 opacity-[0.07]">{icon}</div>
      <div className="relative flex flex-col gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600">{icon}</div>
        <div>
          <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">{label}</p>
          <p className={`mt-1 text-2xl font-semibold ${valueClassName}`}>{value}</p>
          {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
        </div>
      </div>
    </div>
  );
}
