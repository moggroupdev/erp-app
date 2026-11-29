import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

export const PRODUCT_BOM_STATUS_VALUES = ["draft", "in_review", "ready"] as const;

export type ProductBomStatus = (typeof PRODUCT_BOM_STATUS_VALUES)[number];

export const PRODUCT_BOM_STATUSES = Object.fromEntries(
  PRODUCT_BOM_STATUS_VALUES.map((status) => [status.toUpperCase(), status]),
) as {
  [K in Uppercase<ProductBomStatus>]: Lowercase<K>;
};

// ================ Labels ================

export const PRODUCT_BOM_STATUS_LABELS: LocalizedEntity<ProductBomStatus> = {
  draft: {
    value: "draft",
    label: {
      en: "Draft",
      ar: "مسودة",
    },
  },
  in_review: {
    value: "in_review",
    label: {
      en: "In Review",
      ar: "قيد المراجعة",
    },
  },
  ready: {
    value: "ready",
    label: {
      en: "Ready",
      ar: "جاهز",
    },
  },
};

export const PRODUCT_BOM_STATUS_LABELS_LIST = Object.values(PRODUCT_BOM_STATUS_LABELS);

// ================ Helpers ================

export function getProductBomStatusLabel(status: ProductBomStatus, locale: Locale) {
  if (!PRODUCT_BOM_STATUS_LABELS[status]) {
    console.warn(`ProductBomStatus \`${status}\` does not exist in predefined labels.`);
    return status;
  }
  return translate(locale, PRODUCT_BOM_STATUS_LABELS[status].label.en, PRODUCT_BOM_STATUS_LABELS[status].label.ar);
}

export function isValidProductBomStatus(status: string): status is ProductBomStatus {
  return PRODUCT_BOM_STATUS_VALUES.includes(status as ProductBomStatus);
}

export function getProductBomStatusBadgeColor(status: ProductBomStatus): "gray" | "ochre" | "teal" {
  switch (status) {
    case PRODUCT_BOM_STATUSES.READY:
      return "teal";
    case PRODUCT_BOM_STATUSES.IN_REVIEW:
      return "ochre";
    default:
      return "gray";
  }
}

/** Bilingual warning when saving BOM changes while status is ready. */
export function getReadyBomDemotionWarning(translate: (en: string, ar: string) => string) {
  return translate(
    "Saving will move this BOM from Ready to In Review.",
    "سيؤدي الحفظ إلى نقل قائمة المواد من جاهز إلى قيد المراجعة.",
  );
}
