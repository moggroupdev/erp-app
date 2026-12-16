import { getSalesLineKind, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import type { ContractItem, ContractMaterialItem, ContractProductItem, ContractProductUnit } from "@/types/contract";

export type ContractItemSearchMatch = {
  /** Units to show for the line (narrowed to serial matches when the line itself did not match). */
  units: ContractProductUnit[];
  unitsFiltered: boolean;
};

/**
 * Match a contract line against an already-normalized query.
 * Line fields (title, notes, product/material title and code) keep every unit; otherwise only serial matches remain.
 */
export function matchContractItemSearch(item: ContractItem, normalizedQuery: string): ContractItemSearchMatch | null {
  const units = item.itemType === LINE_ITEM_TYPES.MATERIAL ? [] : item.productUnits;
  if (!normalizedQuery) return { units, unitsFiltered: false };

  const haystack = [
    item.title,
    item.notes,
    item.product?.title,
    item.product?.code,
    item.material?.title,
    item.material?.code,
  ]
    .map(normalizeSearchText)
    .join(" ");
  if (haystack.includes(normalizedQuery)) return { units, unitsFiltered: false };

  const matchedUnits = units.filter((unit) => normalizeSearchText(unit.serialNumber).includes(normalizedQuery));
  if (matchedUnits.length === 0) return null;
  return { units: matchedUnits, unitsFiltered: matchedUnits.length !== units.length };
}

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
