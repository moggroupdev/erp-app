"use client";

import {
  getProductUnitStateLabel,
  PRODUCT_UNIT_STATE_SEMANTIC,
  type ProductUnitState,
} from "@/lib/constants/enums/derived/product-unit-states";
import {
  getWarrantyStatusLabel,
  WARRANTY_STATUS_SEMANTIC,
  type WarrantyStatus,
} from "@/lib/constants/enums/derived/warranty-statuses";
import { getSemanticStatusColors } from "@/lib/constants/status-colors";
import { useI18n } from "@/lib/i18n/hooks";
import { formatWarrantyDaysLeft, getWarrantyDaysLeft } from "../helpers";

export function ProductUnitStateBadge({ state }: { state: ProductUnitState }) {
  const { locale } = useI18n();
  const colors = getSemanticStatusColors(PRODUCT_UNIT_STATE_SEMANTIC[state]);

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${colors.surfaceClass} ${colors.textClass}`}
    >
      {getProductUnitStateLabel(state, locale)}
    </span>
  );
}

export function WarrantyStatusBadge({
  status,
  warrantyEndsAt,
  showDaysLeft = false,
}: {
  status: WarrantyStatus;
  warrantyEndsAt?: string | null;
  showDaysLeft?: boolean;
}) {
  const { locale, translate } = useI18n();
  const semantic = WARRANTY_STATUS_SEMANTIC[status];
  const daysLeft = showDaysLeft && status === "active" ? getWarrantyDaysLeft(warrantyEndsAt ?? null) : null;
  const label = getWarrantyStatusLabel(status, locale);

  if (!semantic) return <span className="text-xs whitespace-nowrap text-gray-500">{label}</span>;

  const colors = getSemanticStatusColors(semantic);

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${colors.surfaceClass} ${colors.textClass}`}
      >
        {label}
      </span>
      {daysLeft != null ? (
        <span className="text-xs whitespace-nowrap text-gray-500">{formatWarrantyDaysLeft(daysLeft, translate)}</span>
      ) : null}
    </span>
  );
}
