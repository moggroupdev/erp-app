import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";
import { LINE_ITEM_TYPES, type LineItemType } from "@/lib/constants/enums/line-item-types";
import {
  isSuppliedProduct,
  MATERIAL_TYPES,
  WAREHOUSE_MATERIAL_TYPE_VALUES,
  type MaterialType,
} from "@/lib/constants/enums/material-types";

/** UI classification for sales lines. Persisted `item_type` stays product | material. */
export const SALES_LINE_KIND_VALUES = ["product", "supplied_product", "material"] as const;

export type SalesLineKind = (typeof SALES_LINE_KIND_VALUES)[number];

export const SALES_LINE_KINDS = Object.fromEntries(SALES_LINE_KIND_VALUES.map((kind) => [kind.toUpperCase(), kind])) as {
  [K in Uppercase<SalesLineKind>]: Lowercase<K>;
};

// ================ Labels ================

export const SALES_LINE_KIND_LABELS: LocalizedEntity<SalesLineKind> = {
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
  material: {
    value: "material",
    label: {
      en: "Materials and spare parts",
      ar: "مواد وقطع غيار",
    },
  },
};

export const SALES_LINE_KIND_LABELS_LIST = SALES_LINE_KIND_VALUES.map((kind) => SALES_LINE_KIND_LABELS[kind]);

// ================ Helpers ================

export function getSalesLineKindLabel(kind: SalesLineKind, locale: Locale) {
  if (!SALES_LINE_KIND_LABELS[kind]) {
    console.warn(`SalesLineKind \`${kind}\` does not exist in predefined labels.`);
    return kind;
  }
  return translate(locale, SALES_LINE_KIND_LABELS[kind].label.en, SALES_LINE_KIND_LABELS[kind].label.ar);
}

export function isValidSalesLineKind(kind: string): kind is SalesLineKind {
  return SALES_LINE_KIND_VALUES.includes(kind as SalesLineKind);
}

/** Derive UI kind from persisted item_type and optional material.materialType. */
export function getSalesLineKind(itemType: LineItemType, materialType?: MaterialType | null): SalesLineKind {
  if (itemType === LINE_ITEM_TYPES.PRODUCT) return SALES_LINE_KINDS.PRODUCT;
  if (materialType && isSuppliedProduct(materialType)) return SALES_LINE_KINDS.SUPPLIED_PRODUCT;
  return SALES_LINE_KINDS.MATERIAL;
}

/** Map UI kind back to persisted line_item_type. */
export function salesLineKindToItemType(kind: SalesLineKind): LineItemType {
  return kind === SALES_LINE_KINDS.PRODUCT ? LINE_ITEM_TYPES.PRODUCT : LINE_ITEM_TYPES.MATERIAL;
}

/** Material types allowed in the picker for a given UI kind. Product returns null. */
export function materialTypesForKind(kind: SalesLineKind): MaterialType[] | null {
  if (kind === SALES_LINE_KINDS.PRODUCT) return null;
  if (kind === SALES_LINE_KINDS.SUPPLIED_PRODUCT) return [MATERIAL_TYPES.SUPPLIED_PRODUCTS];
  return [...WAREHOUSE_MATERIAL_TYPE_VALUES];
}
