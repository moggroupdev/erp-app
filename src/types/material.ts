import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { MmSourcingType } from "@/lib/constants/enums/mm-sourcing-types";

export type Material = {
  code: string;
  legacyCode: string | null;
  title: string;
  description: string | null;
  subCategoryId: string;
  materialType: MaterialType;
  unitOfMeasurement: MaterialUnit;
  unitPrice: number;
  quantity: number;
  openingUnitPrice: number | null;
  openingQuantity: number | null;
  minimumStock: number | null;
  marketUnitPrice: number | null;
  marketUnitPriceSetAt: Date | null;
  marketUnitPriceSetBy: string | null;
  marketManufacturingCost: number | null;
  marketManufacturingCostSetAt: Date | null;
  marketManufacturingCostSetBy: string | null;
  deletedAt: Date | null;
  deletedBy: string | null;
  createdAt: Date;
  createdBy: string;
};

export type MaterialUnitConversion = {
  id: string;
  materialCode: string;
  unit: MaterialUnit;
  conversionFactorToBase: number;
  createdAt: Date;
  createdBy: string;
};

export type MaterialUnitConversionSummary = Pick<MaterialUnitConversion, "id" | "unit" | "conversionFactorToBase">;

export type MaterialWithCreator = Omit<
  Material,
  "createdBy" | "marketUnitPriceSetBy" | "marketManufacturingCostSetBy" | "deletedBy"
> & {
  createdBy: { id: string; name: string };
  marketUnitPriceSetBy: { id: string; name: string } | null;
  marketManufacturingCostSetBy: { id: string; name: string } | null;
  deletedBy: { id: string; name: string } | null;
};

export type MaterialWithUnitConversions = Material & { unitConversions: MaterialUnitConversionSummary[] };

export type MaterialWithCreatorAndUnitConversions = MaterialWithCreator & {
  unitConversions: MaterialUnitConversionSummary[];
};

/** Snapshot from `GET /materials/:code/last-purchase-price` (base-unit price). */
export type MaterialLastPurchasePrice = {
  unitPrice: number | null;
  purchasedAt: Date | null;
  supplierName: string | null;
};

export type DeletedMaterial = MaterialWithUnitConversions & {
  deletedAt: string;
  deletedBy: string;
  deletedByName: string | null;
};

/** List rows or detail fetches in material selection flows. */
export type MaterialWithUnitConversionsSelection = MaterialWithUnitConversions | MaterialWithCreatorAndUnitConversions;

// ==================== DTOs ====================

export type CreateMaterialDto = {
  title: string;
  description: string | null;
  subCategoryId: string;
  materialType: MaterialType;
  unitOfMeasurement: MaterialUnit;
  legacyCode: string | null;
  minimumStock: number | null;
};

export type UpdateMaterialDto = Omit<Partial<CreateMaterialDto>, "materialType">;

export type CreateMaterialUnitConversionDto = {
  unit: MaterialUnit;
  conversionFactorToBase: number;
};

export type UpdateMaterialUnitConversionDto = {
  conversionFactorToBase: number;
};

export type SetMaterialMarketPriceDto = {
  marketUnitPrice: number;
};

export type SetMaterialMarketManufacturingCostDto = {
  marketManufacturingCost: number;
};

export type SetMaterialTypeDto = {
  materialType: MaterialType;
  defaultMmSourcingType?: MmSourcingType;
  confirmed?: boolean;
};

export type MaterialTypeChangeImpact = {
  currentType: MaterialType;
  targetType: MaterialType;
  blocked: boolean;
  blockReason: string | null;
  affectedBomLines: {
    id: string;
    productDimensionId: string;
    productCode: string;
    productTitle: string;
  }[];
};

export type MaterialDeleteReferenceGroupKey =
  | "unitConversions"
  | "ownMmBomLines"
  | "componentOfMmBoms"
  | "productBomLines"
  | "purchaseRequisitions"
  | "purchaseOrders"
  | "inventoryTransactions"
  | "legacyIssuePermits"
  | "maintenanceOrders"
  | "outsourcingOrders"
  | "requestForQuotations"
  | "supplierQuotations"
  | "contractItems"
  | "offerItems"
  | "inquiryItems";

export type MaterialDeleteReferenceGroup = {
  key: MaterialDeleteReferenceGroupKey;
  count: number;
  samples: string[];
};

export type MaterialDeleteImpact = {
  code: string;
  title: string;
  materialType: MaterialType;
  alreadyDeleted: boolean;
  canHardDelete: boolean;
  totalReferenceCount: number;
  groups: MaterialDeleteReferenceGroup[];
};

export type DeleteMaterialDto = {
  confirmationCode: string;
  permanent?: boolean;
};

export type MaterialMergeFigures = {
  quantity: number;
  unitPrice: number;
  openingQuantity: number | null;
  openingUnitPrice: number | null;
  minimumStock: number | null;
  marketUnitPrice: number | null;
  marketManufacturingCost: number | null;
};

export type MaterialMergeConversionDrop = {
  kind: "drop";
  id: string;
  unit: string;
  reason: string;
};

export type MaterialMergeConversionRepoint = {
  kind: "repoint";
  id: string;
  unit: string;
  oldFactor: number;
  newFactor: number;
};

export type MaterialMergeConversionAction = MaterialMergeConversionDrop | MaterialMergeConversionRepoint;

export type MaterialMergeSummary = {
  code: string;
  title: string;
  legacyCode: string | null;
  materialType: MaterialType;
  unitOfMeasurement: MaterialUnit;
  deletedAt: string | null;
  conversions: { id: string; unit: MaterialUnit; conversionFactorToBase: number }[];
};

export type MaterialMergePreview = {
  kept: MaterialMergeSummary;
  removed: MaterialMergeSummary;
  factor: number | null;
  conversionPlan: {
    actions: MaterialMergeConversionAction[];
    addRemovedBase: boolean;
  } | null;
  referenceCounts: { key: MaterialDeleteReferenceGroupKey; count: number }[];
  figuresBefore: MaterialMergeFigures | null;
  figuresAfter: MaterialMergeFigures | null;
  legacyCodeWarning: string | null;
  blockers: string[];
  canMerge: boolean;
};

export type MergeMaterialDto = {
  removeCode: string;
  confirmationCode: string;
};
