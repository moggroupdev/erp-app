import type { SemanticStatus } from "@/lib/constants/status-colors";
import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

/** Derived (not a DB enum): computed from `cancelledAt` / `customerReceivedAt`. Mirrors erp-server `PRODUCT_UNIT_STATE_VALUES`. */
export const PRODUCT_UNIT_STATE_VALUES = ["active", "received", "cancelled"] as const;

export type ProductUnitState = (typeof PRODUCT_UNIT_STATE_VALUES)[number];

export const PRODUCT_UNIT_STATES = Object.fromEntries(
  PRODUCT_UNIT_STATE_VALUES.map((state) => [state.toUpperCase(), state]),
) as {
  [K in Uppercase<ProductUnitState>]: Lowercase<K>;
};

// ================ Labels ================

export const PRODUCT_UNIT_STATE_LABELS: LocalizedEntity<ProductUnitState> = {
  active: {
    value: "active",
    label: { en: "Active", ar: "قيد التنفيذ" },
  },
  received: {
    value: "received",
    label: { en: "Received by customer", ar: "تم استلامها من العميل" },
  },
  cancelled: {
    value: "cancelled",
    label: { en: "Cancelled", ar: "ملغاة" },
  },
};

export const PRODUCT_UNIT_STATE_LABELS_LIST = Object.values(PRODUCT_UNIT_STATE_LABELS);

export const PRODUCT_UNIT_STATE_SEMANTIC: Record<ProductUnitState, SemanticStatus> = {
  active: "info",
  received: "success",
  cancelled: "danger",
};

// ================ Helpers ================

export function getProductUnitStateLabel(state: ProductUnitState, locale: Locale) {
  if (!PRODUCT_UNIT_STATE_LABELS[state]) {
    console.warn(`ProductUnitState \`${state}\` does not exist in predefined labels.`);
    return state;
  }
  return translate(locale, PRODUCT_UNIT_STATE_LABELS[state].label.en, PRODUCT_UNIT_STATE_LABELS[state].label.ar);
}

export function isValidProductUnitState(state: string): state is ProductUnitState {
  return PRODUCT_UNIT_STATE_VALUES.includes(state as ProductUnitState);
}
