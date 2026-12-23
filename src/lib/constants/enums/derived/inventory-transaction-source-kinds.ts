import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

export const INVENTORY_TRANSACTION_SOURCE_KIND_VALUES = [
  "material_purchase_receipt",
  "outsourcing_receipt",
  "outsourcing_order",
  "maintenance_order",
  "production_plan",
  "contract",
  "legacy_issue_permit",
] as const;

export type InventoryTransactionSourceKind = (typeof INVENTORY_TRANSACTION_SOURCE_KIND_VALUES)[number];

export const INVENTORY_TRANSACTION_SOURCE_KINDS = Object.fromEntries(
  INVENTORY_TRANSACTION_SOURCE_KIND_VALUES.map((kind) => [kind.toUpperCase(), kind]),
) as {
  [K in Uppercase<InventoryTransactionSourceKind>]: Lowercase<K>;
};

// ================ Labels ================

export const INVENTORY_TRANSACTION_SOURCE_KIND_LABELS: LocalizedEntity<InventoryTransactionSourceKind> = {
  material_purchase_receipt: {
    value: "material_purchase_receipt",
    label: {
      en: "Materials receipt",
      ar: "سند استلام الخامات",
    },
  },
  outsourcing_receipt: {
    value: "outsourcing_receipt",
    label: {
      en: "Outsourcing receipt",
      ar: "سند استلام التصنيع الخارجي",
    },
  },
  outsourcing_order: {
    value: "outsourcing_order",
    label: {
      en: "Outsourcing order",
      ar: "أمر التصنيع الخارجي",
    },
  },
  maintenance_order: {
    value: "maintenance_order",
    label: {
      en: "Maintenance order",
      ar: "أمر الصيانة",
    },
  },
  production_plan: {
    value: "production_plan",
    label: {
      en: "Production plan",
      ar: "خطة الإنتاج",
    },
  },
  contract: {
    value: "contract",
    label: {
      en: "Contract review",
      ar: "مراجعة العقد",
    },
  },
  legacy_issue_permit: {
    value: "legacy_issue_permit",
    label: {
      en: "Permit",
      ar: "إذن صرف",
    },
  },
};

export const INVENTORY_TRANSACTION_SOURCE_KIND_LABELS_LIST = Object.values(INVENTORY_TRANSACTION_SOURCE_KIND_LABELS);

// ================ Helpers ================

export function getInventoryTransactionSourceKindLabel(kind: InventoryTransactionSourceKind, locale: Locale) {
  if (!INVENTORY_TRANSACTION_SOURCE_KIND_LABELS[kind]) {
    console.warn(`InventoryTransactionSourceKind \`${kind}\` does not exist in predefined labels.`);
    return kind;
  }
  return translate(
    locale,
    INVENTORY_TRANSACTION_SOURCE_KIND_LABELS[kind].label.en,
    INVENTORY_TRANSACTION_SOURCE_KIND_LABELS[kind].label.ar,
  );
}

export function isValidInventoryTransactionSourceKind(kind: string): kind is InventoryTransactionSourceKind {
  return INVENTORY_TRANSACTION_SOURCE_KIND_VALUES.includes(kind as InventoryTransactionSourceKind);
}
