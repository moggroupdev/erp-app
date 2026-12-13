import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

/** Which item-sales sections to load and show. */
export const SALES_ITEM_SALES_SCOPE_VALUES = ["all", "product", "supplied_product", "material"] as const;

export type SalesItemSalesScope = (typeof SALES_ITEM_SALES_SCOPE_VALUES)[number];

export const SALES_ITEM_SALES_SCOPES = Object.fromEntries(
  SALES_ITEM_SALES_SCOPE_VALUES.map((scope) => [scope.toUpperCase(), scope]),
) as {
  [K in Uppercase<SalesItemSalesScope>]: Lowercase<K>;
};

export const SALES_ITEM_SALES_SCOPE_DEFAULT = SALES_ITEM_SALES_SCOPES.ALL;

export const SALES_ITEM_SALES_SCOPE_LABELS: LocalizedEntity<SalesItemSalesScope> = {
  all: {
    value: "all",
    label: {
      en: "All item kinds",
      ar: "كل أنواع الأصناف",
    },
  },
  product: {
    value: "product",
    label: {
      en: "MOG products only",
      ar: "منتجات موج فقط",
    },
  },
  supplied_product: {
    value: "supplied_product",
    label: {
      en: "Supplied products only",
      ar: "المنتجات الموردة فقط",
    },
  },
  material: {
    value: "material",
    label: {
      en: "Materials and spare parts only",
      ar: "المواد وقطع الغيار فقط",
    },
  },
};

export function getSalesItemSalesScopeLabel(scope: SalesItemSalesScope, locale: Locale) {
  if (!SALES_ITEM_SALES_SCOPE_LABELS[scope]) {
    console.warn(`SalesItemSalesScope \`${scope}\` does not exist in predefined labels.`);
    return scope;
  }
  return translate(locale, SALES_ITEM_SALES_SCOPE_LABELS[scope].label.en, SALES_ITEM_SALES_SCOPE_LABELS[scope].label.ar);
}

export function isValidSalesItemSalesScope(value: string | null | undefined): value is SalesItemSalesScope {
  return SALES_ITEM_SALES_SCOPE_VALUES.includes(value as SalesItemSalesScope);
}

export function resolveSalesItemSalesScope(value: string | null | undefined): SalesItemSalesScope {
  return isValidSalesItemSalesScope(value) ? value : SALES_ITEM_SALES_SCOPE_DEFAULT;
}
