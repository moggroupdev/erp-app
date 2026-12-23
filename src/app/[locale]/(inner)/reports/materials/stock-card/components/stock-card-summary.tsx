"use client";

import { ArrowDownToLine, ArrowUpFromLine, Flag, Undo2, Warehouse } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { formatBaseQuantityForDisplay } from "@/lib/helpers/format-quantity";
import type { MaterialsStockCardSummary } from "@/types/reports";
import { reportTheme } from "../../components/report-theme";

export default function StockCardSummary({
  summary,
  factor,
  displayUnit,
}: {
  summary: MaterialsStockCardSummary;
  factor: number;
  displayUnit: MaterialUnit;
}) {
  const { locale, translate } = useI18n();
  const unitLabel = getMaterialUnitLabel(displayUnit, locale);

  const cards = [
    {
      label: translate(`Opening balance (${unitLabel})`, `الرصيد الافتتاحي (${unitLabel})`),
      value: summary.openingBalance,
      icon: <Flag size={20} />,
      valueClassName: reportTheme.kpi.neutral,
    },
    {
      label: translate(`Receipts (${unitLabel})`, `الوارد (${unitLabel})`),
      value: summary.receiptsQuantity,
      icon: <ArrowDownToLine size={20} />,
      valueClassName: reportTheme.kpi.positive,
    },
    {
      label: translate(`Issues (${unitLabel})`, `المنصرف (${unitLabel})`),
      value: summary.issuesQuantity,
      icon: <ArrowUpFromLine size={20} />,
      valueClassName: reportTheme.kpi.negative,
    },
    {
      label: translate(`Returns (${unitLabel})`, `المرتجع (${unitLabel})`),
      value: summary.returnsQuantity,
      icon: <Undo2 size={20} />,
      valueClassName: reportTheme.kpi.positive,
    },
    {
      label: translate(`Closing balance (${unitLabel})`, `الرصيد الختامي (${unitLabel})`),
      value: summary.closingBalance,
      icon: <Warehouse size={20} />,
      valueClassName: summary.closingBalance < 0 ? "text-clay-700" : reportTheme.kpi.neutral,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      {cards.map((card) => (
        <div key={card.label} className="rounded-3xl bg-white p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600">{card.icon}</div>
          <p className="mt-3 text-xs font-medium tracking-wide text-gray-500 uppercase">{card.label}</p>
          <p className={`mt-1 text-2xl font-semibold tabular-nums ${card.valueClassName}`}>
            {formatBaseQuantityForDisplay(card.value, factor)}
          </p>
        </div>
      ))}
    </div>
  );
}
