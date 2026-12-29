import type { Locale } from "@/lib/i18n/config";
import { getMaterialUnitLabel, MATERIAL_UNITS } from "@/lib/constants/enums/material-units";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { ProductionPlanProgressPart } from "@/types/production-plan";

/** Completed over total, e.g. `3/4`. The unit is shown unless the only unit is a plain count. */
export function formatPlanProgress(parts: ProductionPlanProgressPart[] | undefined, locale: Locale) {
  if (!parts) return "";
  const hideUnit = parts.length === 1 && parts[0].unit === MATERIAL_UNITS.COUNT;
  return parts
    .map((part) => {
      const progress = `${formatQuantity(part.completed)}/${formatQuantity(part.total)}`;
      return hideUnit ? progress : `${progress} ${getMaterialUnitLabel(part.unit, locale)}`;
    })
    .join(", ");
}

export function isProgressComplete(parts: { completed: number; total: number }[] | undefined) {
  return !!parts && parts.length > 0 && parts.every((part) => part.completed >= part.total);
}
