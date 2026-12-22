import { getSalesLineKind, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import type { CustomerReturnMaterialItem, CustomerReturnProductItem } from "@/types/customer-return";

export type AggregatedReturnProductLine = {
  key: string;
  title: string | null;
  product: CustomerReturnProductItem["product"];
  productDimension: CustomerReturnProductItem["productDimension"];
  units: CustomerReturnProductItem[];
};

/** Group return product units by contract line for summary UI / print. */
export function aggregateReturnProductItems(items: CustomerReturnProductItem[]): AggregatedReturnProductLine[] {
  const groups = new Map<string, AggregatedReturnProductLine>();

  for (const item of items) {
    const existing = groups.get(item.contractItemId);
    if (existing) {
      existing.units.push(item);
      continue;
    }

    groups.set(item.contractItemId, {
      key: item.contractItemId,
      title: item.title,
      product: item.product,
      productDimension: item.productDimension,
      units: [item],
    });
  }

  return Array.from(groups.values());
}

/** Split return lines into UI kinds (MOG product / supplied product / warehouse material). */
export function partitionReturnItemsByKind(args: {
  items: CustomerReturnProductItem[];
  materialItems: CustomerReturnMaterialItem[];
}) {
  const productItems = [...args.items];
  const materialItems: CustomerReturnMaterialItem[] = [];
  const suppliedProductItems: CustomerReturnMaterialItem[] = [];

  for (const item of args.materialItems) {
    if (getSalesLineKind(LINE_ITEM_TYPES.MATERIAL, item.material.materialType) === SALES_LINE_KINDS.SUPPLIED_PRODUCT) {
      suppliedProductItems.push(item);
      continue;
    }
    materialItems.push(item);
  }

  return { productItems, materialItems, suppliedProductItems };
}

export function receptionVoucherLabel(reception: { code: string; legacyNumber: string | null }) {
  const paper = reception.legacyNumber?.trim();
  return paper || reception.code;
}
