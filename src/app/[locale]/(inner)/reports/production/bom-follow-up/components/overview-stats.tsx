"use client";

import { Boxes, CheckCircle2, FileEdit, ListX, Percent, Ruler } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionBomFollowUpOverview } from "@/types/reports";
import { reportTheme } from "../../components/report-theme";

export default function OverviewStats({ overview }: { overview: ProductionBomFollowUpOverview }) {
  const { translate } = useI18n();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label={translate("Total dimensions", "إجمالي المقاسات")}
        value={overview.totalDimensions}
        hint={translate(
          "All manufactured dimensions matching the current filters",
          "كل مقاسات المنتجات المصنّعة المطابقة لعوامل التصفية الحالية",
        )}
        icon={<Boxes size={20} />}
      />
      <KpiCard
        label={translate("Draft", "مسودة")}
        value={overview.draftCount}
        hint={translate(
          "Dimensions whose BOM has not entered review yet",
          "مقاسات لم تدخل قائمة موادها مرحلة المراجعة بعد",
        )}
        icon={<FileEdit size={20} />}
      />
      <KpiCard
        label={translate("In Review", "قيد المراجعة")}
        value={overview.inReviewCount}
        hint={translate(
          "Dimensions currently under BOM review",
          "مقاسات قائمة موادها قيد المراجعة حالياً",
        )}
        icon={<FileEdit size={20} />}
        valueClassName="text-ochre-700"
      />
      <KpiCard
        label={translate("Ready", "جاهز")}
        value={overview.readyCount}
        hint={translate(
          "Dimensions with a BOM approved as ready for use",
          "مقاسات قائمة موادها معتمدة وجاهزة للاستخدام",
        )}
        icon={<CheckCircle2 size={20} />}
        valueClassName="text-teal-700"
      />
      <KpiCard
        label={translate("Ready percent", "نسبة الجاهز")}
        value={`${overview.readyPercent}%`}
        hint={translate(
          "Share of filtered dimensions marked ready",
          "نسبة المقاسات المعلّمة كجاهزة ضمن نتائج التصفية",
        )}
        icon={<Percent size={20} />}
        valueClassName={reportTheme.kpi.value}
      />
      <KpiCard
        label={translate("Empty BOMs", "قوائم فارغة")}
        value={overview.emptyBomCount}
        hint={translate(
          "Dimensions with no active BOM lines yet",
          "مقاسات بلا أي بنود فعّالة في قائمة المواد",
        )}
        icon={<ListX size={20} />}
        valueClassName={overview.emptyBomCount > 0 ? "text-ochre-700" : reportTheme.kpi.neutral}
      />
      <KpiCard
        label={translate("Standard", "نمطي")}
        value={overview.standardCount}
        hint={translate("Standard (catalog) dimensions", "مقاسات نمطية (من الكتالوج)")}
        icon={<Ruler size={20} />}
      />
      <KpiCard
        label={translate("Non-standard", "غير نمطي")}
        value={overview.nonStandardCount}
        hint={translate("Custom (non-catalog) dimensions", "مقاسات غير نمطية (مخصّصة)")}
        icon={<Ruler size={20} />}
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
          <p className={`mt-1 text-2xl font-semibold tabular-nums ${valueClassName}`}>{value}</p>
          {hint && <p className="mt-1.5 text-xs leading-[1.75] text-gray-500">{hint}</p>}
        </div>
      </div>
    </div>
  );
}
