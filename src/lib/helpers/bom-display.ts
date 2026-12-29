import { getEnteredQuantityInBaseUnit } from "@/lib/helpers/unit-conversion";
import { isManufacturedMaterial } from "@/lib/constants/enums/material-types";
import {
  isExternallyManufacturedMmSourcing,
  usesMmRecipe,
} from "@/lib/constants/enums/mm-sourcing-types";
import {
  COSTING_METHODS,
  ITEM_COSTING_METHODS,
  type CostingMethod,
  type ItemCostingMethod,
} from "@/lib/constants/enums/derived/costing-methods";
import {
  MANUFACTURING_COSTING_METHODS,
  type ManufacturingCostingMethod,
} from "@/lib/constants/enums/derived/manufacturing-costing-methods";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import type { BomItemWithMaterial, BomMmComponent } from "@/types/bom";
import type { MmBom } from "@/types/mm-bom";

export const UNCATEGORIZED_ID = "__uncategorized__";

export type QuantityDisplayMode = "required" | "legacy";

export type MaterialCostPriceFields = {
  unitPrice: number;
  lastPurchasePrice: number | null;
  marketUnitPrice?: number | null;
};

export type FlattenedBomRow = {
  id: string;
  materialCode: string;
  quantityRequired: number;
  legacyQuantity?: number | null;
  unitOfMeasurementSelected: MaterialUnit | null;
  notes: string | null;
  material: BomItemWithMaterial["material"] | BomMmComponent["material"];
  parentManufacturedMaterialTitle: string | null;
  sourceBomItem: BomItemWithMaterial | null;
  productionSubDepartment: ProductionSubDepartment | null;
  manufacturedComponentContext?: {
    parentQuantity: number;
    parentUnit: MaterialUnit | null;
    parentMaterial: UnitConvertibleMaterial;
    componentQuantity: number;
    componentUnit: MaterialUnit | null;
  };
};

export type ManufacturingCostRow = {
  id: string;
  materialCode: string;
  materialTitle: string;
  quantityRequired: number;
  legacyQuantity?: number | null;
  lastOutsourcingCost: number | null;
  lastOutsourcingDate: Date | null;
  marketManufacturingCost: number | null;
  marketManufacturingCostSetAt: Date | null;
  baseQuantity: number;
  isExternallyManufactured: boolean;
  productionSubDepartment: ProductionSubDepartment | null;
  notes: string | null;
  sourceBomItem: BomItemWithMaterial;
};

export type BomDisplayTotals = {
  totalMaterialCost: number;
  totalManufacturingCost: number;
  grandTotalCost: number;
  estimatedUnitPrice: number | null;
  itemCount: number;
  manufacturingItemCount: number;
};

export type AggregatedComponentRequirement = {
  materialCode: string;
  materialTitle: string;
  unitOfMeasurement: MaterialUnit;
  quantityRequired: number;
};

export function getRowCostingMethod(
  rowId: string,
  bomCostingMethod: CostingMethod,
  overrides: Record<string, ItemCostingMethod> | undefined,
): ItemCostingMethod {
  return overrides?.[rowId] ?? bomCostingMethod;
}

export function getRowManufacturingCostingMethod(
  rowId: string,
  overrides: Record<string, ManufacturingCostingMethod> | undefined,
): ManufacturingCostingMethod {
  return overrides?.[rowId] ?? MANUFACTURING_COSTING_METHODS.LAST_OUTSOURCING_COST;
}

export type ManufacturingCostPriceFields = {
  isExternallyManufactured: boolean;
  lastOutsourcingCost: number | null;
  marketManufacturingCost: number | null;
};

export function getManufacturingUnitCost(
  row: ManufacturingCostPriceFields,
  method: ManufacturingCostingMethod,
): number {
  if (!row.isExternallyManufactured) return 0;
  if (method === MANUFACTURING_COSTING_METHODS.MARKET_MANUFACTURING_COST) return row.marketManufacturingCost ?? 0;
  return row.lastOutsourcingCost ?? 0;
}

export function getManufacturingRowCost(
  row: ManufacturingCostRow,
  method: ManufacturingCostingMethod,
): number {
  return row.baseQuantity * getManufacturingUnitCost(row, method);
}

// Materials that were never purchased have no last purchase price, so they cost nothing under that method.
export function getMaterialCostPrice(
  material: MaterialCostPriceFields,
  costingMethod: ItemCostingMethod,
): number {
  if (costingMethod === COSTING_METHODS.LAST_PURCHASE_PRICE) return material.lastPurchasePrice ?? 0;
  if (costingMethod === ITEM_COSTING_METHODS.MARKET_PRICE) return material.marketUnitPrice ?? 0;
  return material.unitPrice;
}

// Auto-fix order for a zero unit price:
// 1. Last purchase price
// 2. Market price
// 3. Average price
const ITEM_COSTING_METHOD_PRIORITY: ItemCostingMethod[] = [
  COSTING_METHODS.LAST_PURCHASE_PRICE,
  ITEM_COSTING_METHODS.MARKET_PRICE,
  COSTING_METHODS.AVERAGE_PRICE,
];

const MANUFACTURING_COSTING_METHOD_PRIORITY: ManufacturingCostingMethod[] = [
  MANUFACTURING_COSTING_METHODS.LAST_OUTSOURCING_COST,
  MANUFACTURING_COSTING_METHODS.MARKET_MANUFACTURING_COST,
];

export function getFirstNonZeroItemCostingMethod(material: MaterialCostPriceFields): ItemCostingMethod | null {
  for (const method of ITEM_COSTING_METHOD_PRIORITY) {
    if (getMaterialCostPrice(material, method) !== 0) return method;
  }
  return null;
}

export function getFirstNonZeroManufacturingCostingMethod(
  row: ManufacturingCostPriceFields,
): ManufacturingCostingMethod | null {
  for (const method of MANUFACTURING_COSTING_METHOD_PRIORITY) {
    if (getManufacturingUnitCost(row, method) !== 0) return method;
  }
  return null;
}

type UnitConvertibleMaterial = {
  unitOfMeasurement: MaterialUnit;
  unitConversions: { unit: MaterialUnit; conversionFactorToBase: number }[];
};

function getBomLineBaseQuantity(quantity: number, item: BomItemWithMaterial): number {
  return getEnteredQuantityInBaseUnit(
    quantity,
    item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement,
    item.material,
  );
}

/** MM recipe quantities are per one base unit of the manufactured material. */
function getMmRecipeMultiplier(args: {
  quantityRequired: number | null;
  unitOfMeasurement: MaterialUnit | null;
  unitOfMeasurementSelected: MaterialUnit | null;
  unitConversions: { unit: MaterialUnit; conversionFactorToBase: number }[];
}): number {
  if (typeof args.quantityRequired !== "number" || args.quantityRequired <= 0) return 1;
  if (!args.unitOfMeasurement) return 1;

  return getEnteredQuantityInBaseUnit(
    args.quantityRequired,
    args.unitOfMeasurementSelected ?? args.unitOfMeasurement,
    {
      unitOfMeasurement: args.unitOfMeasurement,
      unitConversions: args.unitConversions,
    },
  );
}

export function getMaterialLineCost(
  quantity: number,
  unitOfMeasurementSelected: MaterialUnit | null | undefined,
  material: UnitConvertibleMaterial & MaterialCostPriceFields,
  costingMethod: ItemCostingMethod,
): number {
  const baseQuantity = getEnteredQuantityInBaseUnit(quantity, unitOfMeasurementSelected, material);
  return baseQuantity * getMaterialCostPrice(material, costingMethod);
}

function includeInQuantityMode(
  item: { quantityRequired: number; noLongerUsed: boolean },
  quantityMode: QuantityDisplayMode,
) {
  if (quantityMode === "legacy") return true;
  // Required mode is the working BOM: retired comparison lines stay hidden.
  return !item.noLongerUsed && item.quantityRequired > 0;
}

export function getFlattenedMaterialRows(
  items: BomItemWithMaterial[],
  quantityMode: QuantityDisplayMode = "required",
): FlattenedBomRow[] {
  const rows: FlattenedBomRow[] = [];
  const filteredItems = items.filter((item) => includeInQuantityMode(item, quantityMode));

  for (const item of filteredItems) {
    const expandRecipe =
      isManufacturedMaterial(item.material.materialType) && usesMmRecipe(item.mmSourcingType);

    const parentQty =
      quantityMode === "legacy" ? (item.legacyQuantity ?? 0) : item.quantityRequired;

    if (expandRecipe) {
      for (const component of item.material.manufacturedMaterialBoms ?? []) {
        const componentUnit = component.unitOfMeasurementSelected ?? component.material.unitOfMeasurement;
        const compQty = component.quantityRequired;
        const parentBaseQty = getBomLineBaseQuantity(parentQty, item);
        // MM recipes have no legacy quantity; scale the parent line in base units, or stay null when the parent has none.
        const scaledLegacyQuantity =
          item.legacyQuantity == null ? null : getBomLineBaseQuantity(item.legacyQuantity, item) * compQty;

        rows.push({
          id: `${item.id}:${component.id}`,
          materialCode: component.materialCode,
          quantityRequired: parentBaseQty * compQty,
          legacyQuantity: scaledLegacyQuantity,
          unitOfMeasurementSelected: componentUnit,
          notes: component.notes,
          material: component.material,
          parentManufacturedMaterialTitle: item.material.title,
          sourceBomItem: null,
          productionSubDepartment: item.productionSubDepartment,
          manufacturedComponentContext: {
            parentQuantity: parentQty,
            parentUnit: item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement,
            parentMaterial: item.material,
            componentQuantity: compQty,
            componentUnit,
          },
        });
      }

      continue;
    }

    // Raw/spare, purchased MM, or legacy null-sourcing MM: price as a normal material row.
    const qty = quantityMode === "legacy" ? (item.legacyQuantity ?? 0) : item.quantityRequired;

    rows.push({
      id: item.id,
      materialCode: item.materialCode,
      quantityRequired: qty,
      legacyQuantity: item.legacyQuantity,
      unitOfMeasurementSelected: item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement,
      notes: item.notes,
      material: item.material,
      parentManufacturedMaterialTitle: null,
      sourceBomItem: item,
      productionSubDepartment: item.productionSubDepartment,
    });
  }

  return rows;
}

export function getManufacturingCostRows(
  items: BomItemWithMaterial[],
  quantityMode: QuantityDisplayMode = "required",
): ManufacturingCostRow[] {
  const filteredItems = items.filter((item) => includeInQuantityMode(item, quantityMode));

  return filteredItems
    .filter(
      (item) =>
        isManufacturedMaterial(item.material.materialType) && usesMmRecipe(item.mmSourcingType),
    )
    .map((item) => {
      const isExternallyManufactured = isExternallyManufacturedMmSourcing(item.mmSourcingType);
      const qty = quantityMode === "legacy" ? (item.legacyQuantity ?? 0) : item.quantityRequired;
      const baseQuantity = getEnteredQuantityInBaseUnit(
        qty,
        item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement,
        item.material,
      );

      return {
        id: item.id,
        materialCode: item.material.code,
        materialTitle: item.material.title,
        quantityRequired: qty,
        legacyQuantity: item.legacyQuantity,
        lastOutsourcingCost: isExternallyManufactured ? (item.material.lastOutsourcingCost ?? null) : null,
        lastOutsourcingDate: isExternallyManufactured ? (item.material.lastOutsourcingDate ?? null) : null,
        marketManufacturingCost: isExternallyManufactured ? (item.material.marketManufacturingCost ?? null) : null,
        marketManufacturingCostSetAt: isExternallyManufactured
          ? (item.material.marketManufacturingCostSetAt ?? null)
          : null,
        baseQuantity,
        isExternallyManufactured,
        productionSubDepartment: item.productionSubDepartment,
        notes: item.notes,
        sourceBomItem: item,
      };
    });
}

export function getFlattenedRowLineCost(row: FlattenedBomRow, costingMethod: ItemCostingMethod): number {
  if (row.manufacturedComponentContext) {
    const ctx = row.manufacturedComponentContext;
    const parentBaseQuantity = getEnteredQuantityInBaseUnit(ctx.parentQuantity, ctx.parentUnit, ctx.parentMaterial);
    const componentBaseQuantity = getEnteredQuantityInBaseUnit(
      ctx.componentQuantity,
      ctx.componentUnit,
      row.material,
    );

    return parentBaseQuantity * componentBaseQuantity * getMaterialCostPrice(row.material, costingMethod);
  }

  return getMaterialLineCost(row.quantityRequired, row.unitOfMeasurementSelected, row.material, costingMethod);
}

export function getBomDisplayTotals(args: {
  materialRows: FlattenedBomRow[];
  manufacturingRows: ManufacturingCostRow[];
  pricingFactor: number | null | undefined;
  costingMethod: CostingMethod;
  itemCostingOverrides?: Record<string, ItemCostingMethod>;
  manufacturingCostingOverrides?: Record<string, ManufacturingCostingMethod>;
}): BomDisplayTotals {
  const totalMaterialCost = args.materialRows.reduce((sum, row) => {
    const method = getRowCostingMethod(row.id, args.costingMethod, args.itemCostingOverrides);
    return sum + getFlattenedRowLineCost(row, method);
  }, 0);
  const totalManufacturingCost = args.manufacturingRows.reduce((sum, row) => {
    const method = getRowManufacturingCostingMethod(row.id, args.manufacturingCostingOverrides);
    return sum + getManufacturingRowCost(row, method);
  }, 0);
  const grandTotalCost = totalMaterialCost + totalManufacturingCost;
  const pricingFactor = args.pricingFactor != null ? Number(args.pricingFactor) : null;

  return {
    totalMaterialCost,
    totalManufacturingCost,
    grandTotalCost,
    estimatedUnitPrice: pricingFactor != null && pricingFactor > 0 ? grandTotalCost * pricingFactor : null,
    itemCount: args.materialRows.length,
    manufacturingItemCount: args.manufacturingRows.length,
  };
}

export type BomQuantityComparisonRow = {
  id: string;
  materialCode: string;
  newQuantity: number;
  oldQuantity: number | null;
  unitOfMeasurementSelected: MaterialUnit | null;
  notes: string | null;
  noLongerUsed: boolean;
  material: BomItemWithMaterial["material"] | BomMmComponent["material"];
  parentManufacturedMaterialTitle: string | null;
  productionSubDepartment: ProductionSubDepartment | null;
  manufacturedComponentContext?: {
    parentNewQuantity: number;
    parentOldQuantity: number | null;
    parentUnit: MaterialUnit | null;
    parentMaterial: UnitConvertibleMaterial;
    componentQuantity: number;
    componentUnit: MaterialUnit | null;
  };
};

export type BomQuantityComparisonManufacturingRow = {
  id: string;
  materialCode: string;
  materialTitle: string;
  newQuantity: number;
  oldQuantity: number | null;
  newBaseQuantity: number;
  oldBaseQuantity: number | null;
  lastOutsourcingCost: number | null;
  marketManufacturingCost: number | null;
  isExternallyManufactured: boolean;
  productionSubDepartment: ProductionSubDepartment | null;
  notes: string | null;
  sourceBomItem: BomItemWithMaterial;
};

export type QuantityComparisonSide = "old" | "new";

/** Keeps both quantities on every BOM line, including retired and zero-required rows. */
export function getQuantityComparisonMaterialRows(items: BomItemWithMaterial[]): BomQuantityComparisonRow[] {
  const rows: BomQuantityComparisonRow[] = [];

  for (const item of items) {
    const expandRecipe =
      isManufacturedMaterial(item.material.materialType) && usesMmRecipe(item.mmSourcingType);

    if (expandRecipe) {
      for (const component of item.material.manufacturedMaterialBoms ?? []) {
        const componentUnit = component.unitOfMeasurementSelected ?? component.material.unitOfMeasurement;
        const compQty = component.quantityRequired;
        const scaledLegacyQuantity =
          item.legacyQuantity == null ? null : getBomLineBaseQuantity(item.legacyQuantity, item) * compQty;

        rows.push({
          id: `${item.id}:${component.id}`,
          materialCode: component.materialCode,
          newQuantity: getBomLineBaseQuantity(item.quantityRequired, item) * compQty,
          oldQuantity: scaledLegacyQuantity,
          unitOfMeasurementSelected: componentUnit,
          notes: component.notes,
          noLongerUsed: item.noLongerUsed,
          material: component.material,
          parentManufacturedMaterialTitle: item.material.title,
          productionSubDepartment: item.productionSubDepartment,
          manufacturedComponentContext: {
            parentNewQuantity: item.quantityRequired,
            parentOldQuantity: item.legacyQuantity,
            parentUnit: item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement,
            parentMaterial: item.material,
            componentQuantity: compQty,
            componentUnit,
          },
        });
      }

      continue;
    }

    rows.push({
      id: item.id,
      materialCode: item.materialCode,
      newQuantity: item.quantityRequired,
      oldQuantity: item.legacyQuantity,
      unitOfMeasurementSelected: item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement,
      notes: item.notes,
      noLongerUsed: item.noLongerUsed,
      material: item.material,
      parentManufacturedMaterialTitle: null,
      productionSubDepartment: item.productionSubDepartment,
    });
  }

  return rows;
}

export function getQuantityComparisonManufacturingRows(
  items: BomItemWithMaterial[],
): BomQuantityComparisonManufacturingRow[] {
  return items
    .filter(
      (item) => isManufacturedMaterial(item.material.materialType) && usesMmRecipe(item.mmSourcingType),
    )
    .map((item) => {
      const isExternallyManufactured = isExternallyManufacturedMmSourcing(item.mmSourcingType);
      const enteredUnit = item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement;
      const newBaseQuantity = getEnteredQuantityInBaseUnit(item.quantityRequired, enteredUnit, item.material);
      const oldBaseQuantity =
        item.legacyQuantity == null
          ? null
          : getEnteredQuantityInBaseUnit(item.legacyQuantity, enteredUnit, item.material);

      return {
        id: item.id,
        materialCode: item.material.code,
        materialTitle: item.material.title,
        newQuantity: item.quantityRequired,
        oldQuantity: item.legacyQuantity,
        newBaseQuantity,
        oldBaseQuantity,
        lastOutsourcingCost: isExternallyManufactured ? (item.material.lastOutsourcingCost ?? null) : null,
        marketManufacturingCost: isExternallyManufactured ? (item.material.marketManufacturingCost ?? null) : null,
        isExternallyManufactured,
        productionSubDepartment: item.productionSubDepartment,
        notes: item.notes,
        sourceBomItem: item,
      };
    });
}

export function getQuantityComparisonRowLineCost(
  row: BomQuantityComparisonRow,
  side: QuantityComparisonSide,
  costingMethod: ItemCostingMethod,
): number | null {
  if (row.manufacturedComponentContext) {
    const ctx = row.manufacturedComponentContext;
    const parentQuantity = side === "old" ? ctx.parentOldQuantity : ctx.parentNewQuantity;
    if (parentQuantity == null) return null;

    const parentBaseQuantity = getEnteredQuantityInBaseUnit(parentQuantity, ctx.parentUnit, ctx.parentMaterial);
    const componentBaseQuantity = getEnteredQuantityInBaseUnit(
      ctx.componentQuantity,
      ctx.componentUnit,
      row.material,
    );

    return parentBaseQuantity * componentBaseQuantity * getMaterialCostPrice(row.material, costingMethod);
  }

  const quantity = side === "old" ? row.oldQuantity : row.newQuantity;
  if (quantity == null) return null;

  return getMaterialLineCost(quantity, row.unitOfMeasurementSelected, row.material, costingMethod);
}

export function getQuantityComparisonManufacturingRowCost(
  row: BomQuantityComparisonManufacturingRow,
  side: QuantityComparisonSide,
  method: ManufacturingCostingMethod,
): number | null {
  const baseQuantity = side === "old" ? row.oldBaseQuantity : row.newBaseQuantity;
  if (baseQuantity == null) return null;

  return baseQuantity * getManufacturingUnitCost(row, method);
}

export function aggregateMmComponentRequirements(
  selections: { mmBom: MmBom | undefined; multiplier: number }[],
): AggregatedComponentRequirement[] {
  const byMaterialCode = new Map<string, AggregatedComponentRequirement>();

  for (const { mmBom, multiplier } of selections) {
    if (!mmBom || multiplier <= 0) continue;

    for (const component of mmBom.manufacturedMaterialBoms) {
      const componentBaseQuantity = getEnteredQuantityInBaseUnit(
        component.quantityRequired,
        component.unitOfMeasurementSelected,
        component.material,
      );
      const quantityRequired = componentBaseQuantity * multiplier;
      const existing = byMaterialCode.get(component.materialCode);

      if (existing) {
        existing.quantityRequired += quantityRequired;
        continue;
      }

      byMaterialCode.set(component.materialCode, {
        materialCode: component.materialCode,
        materialTitle: component.material.title,
        unitOfMeasurement: component.material.unitOfMeasurement,
        quantityRequired,
      });
    }
  }

  return Array.from(byMaterialCode.values());
}

export type MmComponentGroup = {
  key: string;
  materialCode: string;
  materialTitle: string;
  unitOfMeasurementSelected: MaterialUnit | null;
  quantityRequired: number | null;
  components: AggregatedComponentRequirement[];
};

export function groupMmComponentRequirements(
  selections: {
    key: string;
    materialCode: string;
    materialTitle: string;
    unitOfMeasurement: MaterialUnit | null;
    unitOfMeasurementSelected: MaterialUnit | null;
    unitConversions: { unit: MaterialUnit; conversionFactorToBase: number }[];
    quantityRequired: number | null;
    mmBom: MmBom | undefined;
  }[],
): MmComponentGroup[] {
  return selections.map((selection) => {
    const multiplier = getMmRecipeMultiplier(selection);

    return {
      key: selection.key,
      materialCode: selection.materialCode,
      materialTitle: selection.materialTitle,
      unitOfMeasurementSelected: selection.unitOfMeasurementSelected ?? selection.unitOfMeasurement,
      quantityRequired: selection.quantityRequired,
      components: aggregateMmComponentRequirements([{ mmBom: selection.mmBom, multiplier }]),
    };
  });
}
