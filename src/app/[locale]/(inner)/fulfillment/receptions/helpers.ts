import { getSalesLineKind, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import type { CustomerReceptionMaterialItem, CustomerReceptionProductItem } from "@/types/customer-reception";

export type AggregatedReceptionProductLine = {
  key: string;
  title: string | null;
  product: CustomerReceptionProductItem["product"];
  productDimension: CustomerReceptionProductItem["productDimension"];
  units: CustomerReceptionProductItem[];
};

/** Group reception product units by contract line for summary UI / print. */
export function aggregateReceptionProductItems(
  items: CustomerReceptionProductItem[],
): AggregatedReceptionProductLine[] {
  const groups = new Map<string, AggregatedReceptionProductLine>();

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

/** Split reception lines into UI kinds (MOG product / supplied product / warehouse material). */
export function partitionReceptionItemsByKind(args: {
  items: CustomerReceptionProductItem[];
  materialItems: CustomerReceptionMaterialItem[];
}) {
  const productItems = [...args.items];
  const materialItems: CustomerReceptionMaterialItem[] = [];
  const suppliedProductItems: CustomerReceptionMaterialItem[] = [];

  for (const item of args.materialItems) {
    if (getSalesLineKind(LINE_ITEM_TYPES.MATERIAL, item.material.materialType) === SALES_LINE_KINDS.SUPPLIED_PRODUCT) {
      suppliedProductItems.push(item);
      continue;
    }
    materialItems.push(item);
  }

  return { productItems, materialItems, suppliedProductItems };
}
