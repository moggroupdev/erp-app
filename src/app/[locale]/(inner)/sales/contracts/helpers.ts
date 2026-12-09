import { getSalesLineKind, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import type { ContractItem, ContractMaterialItem, ContractProductItem } from "@/types/contract";

export function isOpenLegacyContract(contract: {
  legacyNumber: string | null;
  inquiry: { id: string } | null;
  cancelledAt: string | null;
  completedAt: string | null;
}) {
  return !!contract.legacyNumber && !contract.inquiry && !contract.cancelledAt && !contract.completedAt;
}

/** Split contract lines into UI kinds (product / warehouse material / supplied product). */
export function partitionContractItemsByKind(items: ContractItem[]) {
  const productItems: ContractProductItem[] = [];
  const materialItems: ContractMaterialItem[] = [];
  const suppliedProductItems: ContractMaterialItem[] = [];

  for (const item of items) {
    if (item.itemType === LINE_ITEM_TYPES.PRODUCT) {
      productItems.push(item);
      continue;
    }
    if (getSalesLineKind(item.itemType, item.material.materialType) === SALES_LINE_KINDS.SUPPLIED_PRODUCT) {
      suppliedProductItems.push(item);
      continue;
    }
    materialItems.push(item);
  }

  return { productItems, materialItems, suppliedProductItems };
}

export function getContractStatusLabel(
  contract: { cancelledAt: string | null; completedAt: string | null },
  translate: (en: string, ar: string) => string,
) {
  if (contract.cancelledAt) return { label: translate("Cancelled", "ملغي"), className: "text-clay-600 font-bold" };
  if (contract.completedAt) return { label: translate("Completed", "مكتمل"), className: "text-teal-600 font-bold" };
  return { label: translate("Open", "مفتوح"), className: "text-ochre-600 font-bold" };
}

export function contractItemTitle(item: {
  title: string | null;
  itemType?: string;
  product: { title: string } | null;
  material: { title: string } | null;
}) {
  const lineTitle = item.title?.trim();
  if (lineTitle) return lineTitle;
  if (item.itemType === "material") return item.material?.title ?? "";
  return item.product?.title ?? "";
}
