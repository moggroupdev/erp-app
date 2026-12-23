"use client";

import { useI18n } from "@/lib/i18n/hooks";
import { getStockStatusLabel, STOCK_STATUSES, type StockStatus } from "@/lib/constants/enums/derived/stock-statuses";
import { getSemanticStatusColors, type SemanticStatus } from "@/lib/constants/status-colors";

function stockStatusToSemantic(status: StockStatus): SemanticStatus {
  if (status === STOCK_STATUSES.OUT_OF_STOCK) return "danger";
  if (status === STOCK_STATUSES.LOW_STOCK) return "warning";
  return "success";
}

export default function StockStatusBadge({ status, className = "" }: { status: StockStatus; className?: string }) {
  const { locale } = useI18n();
  const colors = getSemanticStatusColors(stockStatusToSemantic(status));

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${colors.surfaceClass} ${colors.textClass} ${className}`}
    >
      {getStockStatusLabel(status, locale)}
    </span>
  );
}
