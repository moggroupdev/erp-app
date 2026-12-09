import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

/** Report-only kinds for the item sales listing (spare parts split from other materials). */
export const SALES_ITEM_SALES_KIND_VALUES = ["product", "supplied_product", "spare_part", "material"] as const;

export type SalesItemSalesKind = (typeof SALES_ITEM_SALES_KIND_VALUES)[number];

export const SALES_ITEM_SALES_KINDS = Object.fromEntries(
  SALES_ITEM_SALES_KIND_VALUES.map((kind) => [kind.toUpperCase(), kind]),
) as {
  [K in Uppercase<SalesItemSalesKind>]: Lowercase<K>;
};

export const SALES_ITEM_SALES_KIND_LABELS: LocalizedEntity<SalesItemSalesKind> = {
  product: {
    value: "product",
    label: {
      en: "MOG products",
      ar: "منتجات موج",
    },
  },
  supplied_product: {
    value: "supplied_product",
    label: {
      en: "Supplied products",
      ar: "منتجات موردة",
    },
  },
  spare_part: {
    value: "spare_part",
    label: {
      en: "Spare parts",
      ar: "قطع غيار",
    },
  },
  material: {
    value: "material",
    label: {
      en: "Materials",
      ar: "مواد",
    },
  },
};

export const SALES_ITEM_SALES_KIND_LABELS_LIST = SALES_ITEM_SALES_KIND_VALUES.map(
  (kind) => SALES_ITEM_SALES_KIND_LABELS[kind],
);

export function getSalesItemSalesKindLabel(kind: SalesItemSalesKind, locale: Locale) {
  if (!SALES_ITEM_SALES_KIND_LABELS[kind]) {
    console.warn(`SalesItemSalesKind \`${kind}\` does not exist in predefined labels.`);
    return kind;
  }
  return translate(locale, SALES_ITEM_SALES_KIND_LABELS[kind].label.en, SALES_ITEM_SALES_KIND_LABELS[kind].label.ar);
}

export function isValidSalesItemSalesKind(kind: string): kind is SalesItemSalesKind {
  return SALES_ITEM_SALES_KIND_VALUES.includes(kind as SalesItemSalesKind);
}
