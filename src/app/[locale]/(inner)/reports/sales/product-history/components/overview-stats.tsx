"use client";

import { CircleHelp, ClipboardList, Package, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesProductHistoryOverview } from "@/types/reports";
import { reportTheme } from "../../components/report-theme";

export default function OverviewStats({ overview }: { overview: SalesProductHistoryOverview }) {
  const { translate, translation } = useI18n();
  const currency = translation.currency;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label={translate("Lines", "البنود")}
        value={overview.lineCount}
        hint={translate("Active contract review lines for this product.", "بنود مراجعات العقود النشطة لهذا المنتج.")}
        icon={<ClipboardList size={20} />}
        valueClassName={reportTheme.kpi.value}
      />
      <KpiCard
        label={translate("Contract Reviews", "مراجعات العقود")}
        value={overview.contractCount}
        hint={translate("Distinct contract reviews in this period.", "مراجعات عقود مميزة في هذه الفترة.")}
        icon={<Package size={20} />}
      />
      <KpiCard
        label={translate("Total Quantity", "إجمالي الكمية")}
        value={formatQuantity(overview.totalQuantity)}
        hint={translate("Sum of entered quantities on active lines.", "مجموع الكميات المدخلة في البنود النشطة.")}
        icon={<Package size={20} />}
        valueClassName={reportTheme.kpi.info}
      />
      <KpiCard
        label={translate(`Total Amount (${currency})`, `إجمالي المبلغ (${currency})`)}
        value={formatMoney(overview.totalAmount, currency)}
        hint={translate(
          `${overview.unpricedLineCount} unpriced line${overview.unpricedLineCount === 1 ? "" : "s"}.`,
          `${overview.unpricedLineCount} بند غير مسعّر.`,
        )}
        icon={overview.unpricedLineCount > 0 ? <CircleHelp size={20} /> : <Wallet size={20} />}
        valueClassName={overview.unpricedLineCount > 0 ? reportTheme.kpi.warning : reportTheme.kpi.value}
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
