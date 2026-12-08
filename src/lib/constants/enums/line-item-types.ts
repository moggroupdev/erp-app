import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

export const LINE_ITEM_TYPE_VALUES = ["product", "material"] as const;

export type LineItemType = (typeof LINE_ITEM_TYPE_VALUES)[number];

export const LINE_ITEM_TYPES = Object.fromEntries(
  LINE_ITEM_TYPE_VALUES.map((type) => [type.toUpperCase(), type]),
) as {
  [K in Uppercase<LineItemType>]: Lowercase<K>;
};

// ================ Labels ================

export const LINE_ITEM_TYPE_LABELS: LocalizedEntity<LineItemType> = {
  product: {
    value: "product",
    label: {
      en: "Product",
      ar: "منتج",
    },
  },
  material: {
    value: "material",
    label: {
      en: "Material",
      ar: "مادة",
    },
  },
};

export const LINE_ITEM_TYPE_LABELS_LIST = Object.values(LINE_ITEM_TYPE_LABELS);

// ================ Helpers ================

export function getLineItemTypeLabel(itemType: LineItemType, locale: Locale) {
  if (!LINE_ITEM_TYPE_LABELS[itemType]) {
    console.warn(`LineItemType \`${itemType}\` does not exist in predefined labels.`);
    return itemType;
  } else
    return translate(locale, LINE_ITEM_TYPE_LABELS[itemType].label.en, LINE_ITEM_TYPE_LABELS[itemType].label.ar);
}

export function isValidLineItemType(itemType: string): itemType is LineItemType {
  return LINE_ITEM_TYPE_VALUES.includes(itemType as LineItemType);
}
