"use client";

import type { LucideIcon } from "lucide-react";
import { Boxes, CircleCheck, PackageX, TriangleAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { getStockStatusLabel, STOCK_STATUSES, type StockStatus } from "@/lib/constants/enums/derived/stock-statuses";
import type { MaterialsCurrentQuantityRow } from "@/types/reports";

type Tone = {
  icon: string;
  value: string;
  bar: string;
  active: string;
};

const TONES = {
  total: {
    icon: "bg-haze-50 text-haze-700",
    value: "text-gray-900",
    bar: "bg-haze-600",
    active: "border-haze-600 ring-haze-100",
  },
  inStock: {
    icon: "bg-teal-50 text-teal-700",
    value: "text-teal-700",
    bar: "bg-teal-600",
    active: "border-teal-600 ring-teal-100",
  },
  lowStock: {
    icon: "bg-ochre-50 text-ochre-700",
    value: "text-ochre-700",
    bar: "bg-ochre-600",
    active: "border-ochre-600 ring-ochre-100",
  },
  outOfStock: {
    icon: "bg-clay-50 text-clay-700",
    value: "text-clay-700",
    bar: "bg-clay-600",
    active: "border-clay-600 ring-clay-100",
  },
} satisfies Record<string, Tone>;

function percent(part: number, whole: number) {
  if (whole <= 0) return 0;
  return (part / whole) * 100;
}

function formatPercent(value: number) {
  if (value > 0 && value < 1) return "<1%";
  return `${Math.round(value)}%`;
}

export default function CurrentQuantitiesKpis({
  rows,
  activeStatus,
  onStatusChange,
}: {
  /** Rows matching every filter except stock status. */
  rows: MaterialsCurrentQuantityRow[];
  activeStatus: string | null;
  onStatusChange: (status: StockStatus | null) => void;
}) {
  const { locale, translate } = useI18n();

  let inStock = 0;
  let lowStock = 0;
  let outOfStock = 0;
  let negative = 0;
  for (const row of rows) {
    if (row.stockStatus === STOCK_STATUSES.OUT_OF_STOCK) outOfStock += 1;
    else if (row.stockStatus === STOCK_STATUSES.LOW_STOCK) lowStock += 1;
    else inStock += 1;
    if (row.currentQuantity < 0) negative += 1;
  }
  const total = rows.length;
  const inStockPct = percent(inStock, total);
  const lowStockPct = percent(lowStock, total);
  const outOfStockPct = percent(outOfStock, total);

  function toggleStatus(status: StockStatus) {
    onStatusChange(activeStatus === status ? null : status);
  }

  return (
    <section className="rounded-3xl bg-white p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={translate("Materials", "المواد")}
          value={total}
          hint={translate("Matching the current filters", "مطابقة للفلاتر الحالية")}
          icon={Boxes}
          tone={TONES.total}
          active={activeStatus == null}
          onClick={() => onStatusChange(null)}
        />
        <KpiCard
          label={getStockStatusLabel(STOCK_STATUSES.IN_STOCK, locale)}
          value={inStock}
          share={inStockPct}
          hint={translate(`${formatPercent(inStockPct)} of materials`, `${formatPercent(inStockPct)} من المواد`)}
          icon={CircleCheck}
          tone={TONES.inStock}
          active={activeStatus === STOCK_STATUSES.IN_STOCK}
          onClick={() => toggleStatus(STOCK_STATUSES.IN_STOCK)}
        />
        <KpiCard
          label={getStockStatusLabel(STOCK_STATUSES.LOW_STOCK, locale)}
          value={lowStock}
          share={lowStockPct}
          hint={translate(`${formatPercent(lowStockPct)} of materials`, `${formatPercent(lowStockPct)} من المواد`)}
          icon={TriangleAlert}
          tone={TONES.lowStock}
          active={activeStatus === STOCK_STATUSES.LOW_STOCK}
          onClick={() => toggleStatus(STOCK_STATUSES.LOW_STOCK)}
        />
        <KpiCard
          label={getStockStatusLabel(STOCK_STATUSES.OUT_OF_STOCK, locale)}
          value={outOfStock}
          share={outOfStockPct}
          hint={
            negative > 0
              ? translate(
                  `${formatPercent(outOfStockPct)} of materials · ${negative} below zero`,
                  `${formatPercent(outOfStockPct)} من المواد · ${negative} تحت الصفر`,
                )
              : translate(`${formatPercent(outOfStockPct)} of materials`, `${formatPercent(outOfStockPct)} من المواد`)
          }
          icon={PackageX}
          tone={TONES.outOfStock}
          active={activeStatus === STOCK_STATUSES.OUT_OF_STOCK}
          onClick={() => toggleStatus(STOCK_STATUSES.OUT_OF_STOCK)}
        />
      </div>

      <div className="mt-4">
        <div className="flex h-2 overflow-hidden rounded-full bg-gray-100" aria-hidden>
          <div className="h-full bg-teal-600" style={{ width: `${inStockPct}%` }} />
          <div className="bg-ochre-600 h-full" style={{ width: `${lowStockPct}%` }} />
          <div className="bg-clay-600 h-full" style={{ width: `${outOfStockPct}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500">
          <Legend className="bg-teal-600" label={getStockStatusLabel(STOCK_STATUSES.IN_STOCK, locale)} />
          <Legend className="bg-ochre-600" label={getStockStatusLabel(STOCK_STATUSES.LOW_STOCK, locale)} />
          <Legend className="bg-clay-600" label={getStockStatusLabel(STOCK_STATUSES.OUT_OF_STOCK, locale)} />
        </div>
      </div>
    </section>
  );
}

function KpiCard({
  label,
  value,
  hint,
  share,
  icon: Icon,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: number;
  hint: string;
  share?: number;
  icon: LucideIcon;
  tone: Tone;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex flex-col gap-3 rounded-2xl border bg-white px-4 py-3.5 text-start transition-colors hover:bg-gray-50 ${
        active ? `${tone.active} ring-1` : "border-gray-200"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone.icon}`}>
          <Icon size={16} />
        </span>
      </div>
      <div>
        <p className={`text-2xl font-semibold tabular-nums ${tone.value}`}>{value.toLocaleString()}</p>
        <p className="mt-0.5 text-xs text-gray-500">{hint}</p>
      </div>
      {share != null ? (
        <div className="h-1 overflow-hidden rounded-full bg-gray-100" aria-hidden>
          <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${share}%` }} />
        </div>
      ) : (
        <div className="h-1" aria-hidden />
      )}
    </button>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-full ${className}`} />
      {label}
    </span>
  );
}
