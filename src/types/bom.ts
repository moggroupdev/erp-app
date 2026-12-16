import type { ProductBomStatus } from "@/lib/constants/enums/product-bom-status";
import type { ProductSourceType } from "@/lib/constants/enums/product-source-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MmSourcingType } from "@/lib/constants/enums/mm-sourcing-types";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import type { MaterialUnitConversionSummary } from "@/types/material";

export type BomItem = {
  id: string;
  productDimensionId: string;
  materialCode: string;
  quantityRequired: number;
  unitOfMeasurementSelected: MaterialUnit | null;
  productionSubDepartment: ProductionSubDepartment | null;
  mmSourcingType: MmSourcingType | null;
  legacyQuantity: number | null;
  noLongerUsed: boolean;
  notes: string | null;
  createdAt: Date;
  createdBy: string;
};

export type BomMmComponent = {
  id: string;
  materialCode: string;
  quantityRequired: number;
  unitOfMeasurementSelected: MaterialUnit | null;
  notes: string | null;
  material: {
    code: string;
    title: string;
    materialType: MaterialType;
    subCategoryId: string;
    unitOfMeasurement: MaterialUnit;
    unitPrice: number;
    lastPurchasePrice: number | null;
    lastPurchaseDate: Date | null;
    marketUnitPrice: number | null;
    marketUnitPriceSetAt: Date | null;
    unitConversions: MaterialUnitConversionSummary[];
  };
};

export type BomItemWithMaterial = {
  id: string;
  productDimensionId: string;
  materialCode: string;
  quantityRequired: number;
  unitOfMeasurementSelected: MaterialUnit | null;
  productionSubDepartment: ProductionSubDepartment | null;
  mmSourcingType: MmSourcingType | null;
  legacyQuantity: number | null;
  noLongerUsed: boolean;
  notes: string | null;
  material: {
    code: string;
    title: string;
    materialType: MaterialType;
    subCategoryId: string;
    unitOfMeasurement: MaterialUnit;
    unitPrice: number;
    lastPurchasePrice: number | null;
    lastPurchaseDate: Date | null;
    lastOutsourcingCost: number | null;
    lastOutsourcingDate: Date | null;
    marketUnitPrice: number | null;
    marketUnitPriceSetAt: Date | null;
    marketManufacturingCost: number | null;
    marketManufacturingCostSetAt: Date | null;
    unitConversions: MaterialUnitConversionSummary[];
    // For manufactured materials, we need to get the components of the material
    manufacturedMaterialBoms: BomMmComponent[];
  };
};

export type Bom = {
  id: string;
  productCode: string;
  length: number | null;
  depth: number | null;
  diameter: number | null;
  height: number;
  isStandard: boolean;
  bomStatus: ProductBomStatus;
  notes: string | null;
  product: {
    code: string;
    title: string;
    subCategoryId: string;
    sourceType: ProductSourceType;
    estimatedProductionTime: number | null;
    pricingFactor?: number | null;
  };
  standardBoms: BomItemWithMaterial[];
};

/** Product BOM line where this material is used as a component. */
export type BomMaterialUsage = {
  id: string;
  quantityRequired: number;
  unitOfMeasurementSelected: MaterialUnit | null;
  productionSubDepartment: ProductionSubDepartment | null;
  legacyQuantity: number | null;
  notes: string | null;
  dimension: {
    id: string;
    length: number | null;
    depth: number | null;
    diameter: number | null;
    height: number;
  };
  product: {
    code: string;
    title: string;
  };
};

// ==================== DTOs ====================

export type CreateBomItemDto = {
  materialCode: string;
  quantityRequired: number;
  unitOfMeasurementSelected: MaterialUnit;
  productionSubDepartment: ProductionSubDepartment;
  mmSourcingType: MmSourcingType | null;
  legacyQuantity?: number | null;
  noLongerUsed?: boolean;
  notes: string | null;
};

export type CreateBomDto = { items: CreateBomItemDto[] };

export type ReplaceDepartmentBomItemDto = {
  materialCode: string;
  quantityRequired: number;
  unitOfMeasurementSelected: MaterialUnit;
  mmSourcingType: MmSourcingType | null;
  legacyQuantity?: number | null;
  noLongerUsed?: boolean;
  notes: string | null;
};

export type ReplaceDepartmentBomDto = { items: ReplaceDepartmentBomItemDto[] };

export type UpdateBomItemDto = Partial<Pick<CreateBomItemDto, "quantityRequired" | "notes" | "legacyQuantity" | "noLongerUsed">> & {
  materialCode: string;
  unitOfMeasurementSelected: MaterialUnit;
  productionSubDepartment: ProductionSubDepartment;
  mmSourcingType: MmSourcingType | null;
};

export type SetBomStatusDto = {
  bomStatus: ProductBomStatus;
};

export type CopyBomDto = {
  sourceDimensionId: string;
  /** Omit to copy every source line. */
  productionSubDepartments?: ProductionSubDepartment[];
};
