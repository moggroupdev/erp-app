"use client";

import { CalendarCheck, CalendarClock, CircleDashed, PackageCheck, PackagePlus, ShieldCheck, ShieldOff, XCircle, type LucideIcon } from "lucide-react";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductUnitDetailed } from "@/types/product-unit";
import { buildProductUnitLifecycle, type ProductUnitLifecycleStepKey } from "../../helpers";

const STEP_ICONS: Record<ProductUnitLifecycleStepKey, LucideIcon> = {
  created: PackagePlus,
  customerReceived: PackageCheck,
  warrantyStarted: ShieldCheck,
  warrantyEnds: ShieldOff,
  cancelled: XCircle,
};

type StepTone = "done" | "upcoming" | "pending" | "danger";

const TONE_CLASS: Record<StepTone, { dot: string; text: string }> = {
  done: { dot: "bg-teal-50 text-teal-600", text: "text-gray-900" },
  upcoming: { dot: "bg-ochre-50 text-ochre-600", text: "text-gray-900" },
  pending: { dot: "bg-gray-100 text-gray-400", text: "text-gray-400" },
  danger: { dot: "bg-clay-50 text-clay-600", text: "text-clay-700" },
};

export default function ProductUnitTimeline({ unit }: { unit: ProductUnitDetailed }) {
  const { locale, translate } = useI18n();
  const steps = buildProductUnitLifecycle(unit);

  return (
    <article className="flex flex-col gap-4 rounded-xl bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="bg-haze-50 text-haze-600 flex size-8 shrink-0 items-center justify-center rounded-lg">
          <CalendarClock size={16} strokeWidth={1.75} />
        </span>
        <span className="text-haze-700 text-xs font-semibold">{translate("Lifecycle", "دورة حياة المعدّة")}</span>
      </div>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((step) => {
          const tone: StepTone =
            step.key === "cancelled" ? "danger" : !step.date ? "pending" : step.upcoming ? "upcoming" : "done";
          const toneClass = TONE_CLASS[tone];
          const Icon = step.date ? STEP_ICONS[step.key] : CircleDashed;
          const dateText = step.date
            ? step.key === "created"
              ? formatDateAndTime(step.date, locale)
              : formatDate(step.date, locale)
            : translate("Not yet", "لم يتم بعد");

          return (
            <li key={step.key} className="flex items-start gap-2.5">
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${toneClass.dot}`}>
                {step.date && step.key === "warrantyEnds" && step.upcoming ? (
                  <CalendarCheck size={16} strokeWidth={1.75} />
                ) : (
                  <Icon size={16} strokeWidth={1.75} />
                )}
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="text-xs text-gray-500">{translate(step.label.en, step.label.ar)}</span>
                <span className={`text-sm font-semibold tabular-nums ${toneClass.text}`}>{dateText}</span>
                {step.upcoming ? (
                  <span className="text-ochre-600 text-[11px]">{translate("Upcoming", "قادم")}</span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </article>
  );
}
