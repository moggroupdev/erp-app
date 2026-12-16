import type { ProductUnitState } from "@/lib/constants/enums/derived/product-unit-states";
import type { WarrantyStatus } from "@/lib/constants/enums/derived/warranty-statuses";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from now until the warranty ends (never negative). Null when the warranty has no end date. */
export function getWarrantyDaysLeft(warrantyEndsAt: string | null): number | null {
  if (!warrantyEndsAt) return null;
  const diff = new Date(warrantyEndsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / DAY_MS));
}

export function formatWarrantyDaysLeft(
  days: number,
  translate: (en: string, ar: string) => string,
) {
  if (days === 0) return translate("Ends today", "ينتهي اليوم");
  if (days === 1) return translate("1 day left", "باقي يوم");
  if (days === 2) return translate("2 days left", "باقي يومان");
  if (days >= 3 && days <= 10) return translate(`${days} days left`, `باقي ${days} أيام`);
  return translate(`${days} days left`, `باقي ${days} يومًا`);
}

export type ProductUnitLifecycleStepKey =
  | "created"
  | "customerReceived"
  | "warrantyStarted"
  | "warrantyEnds"
  | "cancelled";

export type ProductUnitLifecycleStep = {
  key: ProductUnitLifecycleStepKey;
  label: { en: string; ar: string };
  date: string | null;
  /** True when the step is a future date (warranty end still ahead). */
  upcoming?: boolean;
};

/** Lifecycle steps backed by implemented modules only (no production, delivery or installation). */
export function buildProductUnitLifecycle(unit: {
  state: ProductUnitState;
  createdAt: string;
  customerReceivedAt: string | null;
  warrantyStartedAt: string | null;
  warrantyEndsAt: string | null;
  warrantyStatus: WarrantyStatus;
  cancelledAt: string | null;
}): ProductUnitLifecycleStep[] {
  const steps: ProductUnitLifecycleStep[] = [
    { key: "created", label: { en: "Created", ar: "تم الإنشاء" }, date: unit.createdAt },
    { key: "customerReceived", label: { en: "Received by customer", ar: "استلام العميل" }, date: unit.customerReceivedAt },
    { key: "warrantyStarted", label: { en: "Warranty start", ar: "بداية الضمان" }, date: unit.warrantyStartedAt },
    {
      key: "warrantyEnds",
      label: { en: "Warranty end", ar: "نهاية الضمان" },
      date: unit.warrantyEndsAt,
      upcoming: unit.warrantyStatus === "active",
    },
  ];

  if (unit.cancelledAt) {
    steps.push({ key: "cancelled", label: { en: "Cancelled", ar: "تم الإلغاء" }, date: unit.cancelledAt });
  }

  return steps;
}
