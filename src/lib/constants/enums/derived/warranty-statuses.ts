import type { SemanticStatus } from "@/lib/constants/status-colors";
import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

/** Derived (not a DB enum): computed from `warrantyStartedAt`. Mirrors erp-server `WARRANTY_STATUS_VALUES`. */
export const WARRANTY_STATUS_VALUES = ["not_started", "active", "expired"] as const;

export type WarrantyStatus = (typeof WARRANTY_STATUS_VALUES)[number];

export const WARRANTY_STATUSES = Object.fromEntries(
  WARRANTY_STATUS_VALUES.map((status) => [status.toUpperCase(), status]),
) as {
  [K in Uppercase<WarrantyStatus>]: Lowercase<K>;
};

// ================ Labels ================

export const WARRANTY_STATUS_LABELS: LocalizedEntity<WarrantyStatus> = {
  not_started: {
    value: "not_started",
    label: { en: "Not started", ar: "لم يبدأ" },
  },
  active: {
    value: "active",
    label: { en: "Active", ar: "ساري" },
  },
  expired: {
    value: "expired",
    label: { en: "Expired", ar: "منتهي" },
  },
};

export const WARRANTY_STATUS_LABELS_LIST = Object.values(WARRANTY_STATUS_LABELS);

export const WARRANTY_STATUS_SEMANTIC: Record<WarrantyStatus, SemanticStatus | null> = {
  not_started: null,
  active: "success",
  expired: "warning",
};

// ================ Helpers ================

export function getWarrantyStatusLabel(status: WarrantyStatus, locale: Locale) {
  if (!WARRANTY_STATUS_LABELS[status]) {
    console.warn(`WarrantyStatus \`${status}\` does not exist in predefined labels.`);
    return status;
  }
  return translate(locale, WARRANTY_STATUS_LABELS[status].label.en, WARRANTY_STATUS_LABELS[status].label.ar);
}

export function isValidWarrantyStatus(status: string): status is WarrantyStatus {
  return WARRANTY_STATUS_VALUES.includes(status as WarrantyStatus);
}
