import {
  getSalesLineKind,
  getSalesLineKindLabel,
  SALES_LINE_KINDS,
  type SalesLineKind,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import {
  getMaterialUnitLabel,
  MATERIAL_UNITS,
  MATERIAL_UNIT_VALUES,
  type MaterialUnit,
} from "@/lib/constants/enums/material-units";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import type { Locale } from "@/lib/i18n/types";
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

/** Lines that still count toward contract quantity totals. */
function isContractItemIncludedInTotals(
  item: { cancelledAt: string | null },
  contractCancelledAt: string | null,
) {
  if (!contractCancelledAt) return !item.cancelledAt;
  return !item.cancelledAt || item.cancelledAt === contractCancelledAt;
}

function sumQuantitiesByUnit(items: ContractMaterialItem[]) {
  const byUnit = new Map<MaterialUnit, number>();
  for (const item of items) {
    const unit = item.unitOfMeasurementSelected;
    byUnit.set(unit, (byUnit.get(unit) ?? 0) + Number(item.quantity));
  }
  return MATERIAL_UNIT_VALUES.filter((unit) => (byUnit.get(unit) ?? 0) !== 0).map((unit) => ({
    unit,
    quantity: byUnit.get(unit)!,
  }));
}

function formatUnitQuantityParts(
  parts: { unit: MaterialUnit; quantity: number }[],
  locale: Locale,
  hideCountUnit: boolean,
) {
  if (parts.length === 0) return formatQuantity(0);
  return parts
    .map((part) => {
      const quantity = formatQuantity(part.quantity);
      if (hideCountUnit && part.unit === MATERIAL_UNITS.COUNT && parts.length === 1) return quantity;
      return `${quantity} ${getMaterialUnitLabel(part.unit, locale)}`;
    })
    .join(", ");
}

export type ContractKindQuantityTotal = {
  kind: SalesLineKind;
  label: string;
  quantityLabel: string;
};

/** Quantity totals for MOG products, supplied products, and materials, using only lines that count. */
export function getContractKindQuantityTotals(
  items: ContractItem[],
  contractCancelledAt: string | null,
  locale: Locale,
): ContractKindQuantityTotal[] {
  const counted = items.filter((item) => isContractItemIncludedInTotals(item, contractCancelledAt));
  const { productItems, materialItems, suppliedProductItems } = partitionContractItemsByKind(counted);

  const totals: ContractKindQuantityTotal[] = [];

  if (productItems.length > 0) {
    totals.push({
      kind: SALES_LINE_KINDS.PRODUCT,
      label: getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale),
      quantityLabel: formatQuantity(productItems.reduce((sum, item) => sum + Number(item.quantity), 0)),
    });
  }

  if (suppliedProductItems.length > 0) {
    totals.push({
      kind: SALES_LINE_KINDS.SUPPLIED_PRODUCT,
      label: getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale),
      quantityLabel: formatUnitQuantityParts(sumQuantitiesByUnit(suppliedProductItems), locale, true),
    });
  }

  if (materialItems.length > 0) {
    totals.push({
      kind: SALES_LINE_KINDS.MATERIAL,
      label: getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale),
      quantityLabel: formatUnitQuantityParts(sumQuantitiesByUnit(materialItems), locale, false),
    });
  }

  return totals;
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
