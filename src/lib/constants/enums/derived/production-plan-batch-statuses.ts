import type { SemanticStatus } from "@/lib/constants/status-colors";
import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

/**
 * Derived (not a DB enum): board filter computed from the batch and its rows. `overdue` is a subset of `open`.
 * Mirrors erp-server `PRODUCTION_PLAN_BATCH_STATUS_FILTER_VALUES`.
 */
export const PRODUCTION_PLAN_BATCH_STATUS_FILTER_VALUES = [
  "open",
  "overdue",
  "completed",
  "carried_over",
  "cancelled",
  "all",
] as const;

export type ProductionPlanBatchStatusFilter = (typeof PRODUCTION_PLAN_BATCH_STATUS_FILTER_VALUES)[number];

/** State of one batch. Overdue is a separate flag on open batches. */
export type ProductionPlanBatchState = Exclude<ProductionPlanBatchStatusFilter, "overdue" | "all">;

export const PRODUCTION_PLAN_BATCH_STATUS_FILTERS = Object.fromEntries(
  PRODUCTION_PLAN_BATCH_STATUS_FILTER_VALUES.map((status) => [status.toUpperCase(), status]),
) as {
  [K in Uppercase<ProductionPlanBatchStatusFilter>]: Lowercase<K>;
};

// ================ Labels ================

export const PRODUCTION_PLAN_BATCH_STATUS_FILTER_LABELS: LocalizedEntity<ProductionPlanBatchStatusFilter> = {
  open: {
    value: "open",
    label: { en: "Open", ar: "مفتوحة" },
  },
  overdue: {
    value: "overdue",
    label: { en: "Overdue", ar: "متأخرة" },
  },
  completed: {
    value: "completed",
    label: { en: "Completed", ar: "مكتملة" },
  },
  carried_over: {
    value: "carried_over",
    label: { en: "Carried over", ar: "مرحّلة" },
  },
  cancelled: {
    value: "cancelled",
    label: { en: "Cancelled", ar: "ملغاة" },
  },
  all: {
    value: "all",
    label: { en: "All", ar: "الكل" },
  },
};

export const PRODUCTION_PLAN_BATCH_STATUS_SEMANTIC: Record<
  Exclude<ProductionPlanBatchStatusFilter, "all">,
  SemanticStatus
> = {
  open: "info",
  overdue: "warning",
  completed: "success",
  carried_over: "accent",
  cancelled: "danger",
};

// ================ Helpers ================

export function getProductionPlanBatchStatusFilterLabel(status: ProductionPlanBatchStatusFilter, locale: Locale) {
  const { label } = PRODUCTION_PLAN_BATCH_STATUS_FILTER_LABELS[status];
  return translate(locale, label.en, label.ar);
}

export function isValidProductionPlanBatchStatusFilter(status: string): status is ProductionPlanBatchStatusFilter {
  return PRODUCTION_PLAN_BATCH_STATUS_FILTER_VALUES.includes(status as ProductionPlanBatchStatusFilter);
}
