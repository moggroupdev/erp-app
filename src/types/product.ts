import type { ProductBomStatus } from "@/lib/constants/enums/product-bom-status";
import type { ProductSourceType } from "@/lib/constants/enums/product-source-types";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";

export type Product = {
  code: string;
  title: string;
  description: string | null;
  subCategoryId: string;
  sourceType: ProductSourceType;
  estimatedProductionTime: number | null;
  pricingFactor?: number | null;
  deletedAt: Date | null;
  createdAt: Date;
  createdBy: string;
};

export type ProductWithCreator = Product & { createdBy: { id: string; name: string } };

export type ProductDimension = {
  id: string;
  productCode: string;
  length: number | null;
  depth: number | null;
  diameter: number | null;
  height: number;
  isStandard: boolean;
  bomStatus: ProductBomStatus;
  notes: string | null;
  createdAt: Date;
  createdBy: string;
  /** Set by `GET products/:code/dimensions`; absent on dimensions nested in product lists. */
  hasBomItems?: boolean;
};

export type ProductDimensionDeleteReferenceGroupKey =
  | "bom_items"
  | "inquiry_items"
  | "preview_items"
  | "offer_items"
  | "contract_items";

export type ProductDimensionDeleteImpact = {
  canDelete: boolean;
  bomItemCount: number;
  totalReferenceCount: number;
  groups: { key: ProductDimensionDeleteReferenceGroupKey; count: number }[];
};

export type ProductWithDimensions = Product & { dimensions: ProductDimension[] };

export type ProductDimensionDrawing = {
  id: string;
  productDimensionId: string;
  title: string;
  originalFilename: string;
  createdAt: Date;
  createdBy: string;
};

export type ProductProductionRoute = {
  id: string;
  productCode: string;
  productionSubDepartment: ProductionSubDepartment;
  sequenceOrder: number;
  completionPercentage: number;
};

// ==================== DTOs ====================

export type CreateProductDto = {
  title: string;
  description: string | null;
  subCategoryId: string;
  sourceType: ProductSourceType;
  estimatedProductionTime: number | null;
};

export type UpdateProductDto = Partial<CreateProductDto>;

export type SetProductPricingFactorDto = {
  pricingFactor: number;
};

export type CreateProductDimensionDto = {
  length: number | null;
  depth: number | null;
  diameter: number | null;
  height: number;
  isStandard: boolean | null;
  notes: string | null;
};

export type UpdateProductDimensionDto = CreateProductDimensionDto;

export type DeleteProductDimensionDto = {
  confirmationCode: string;
};

export type CreateProductProductionRouteDto = {
  productionSubDepartment: ProductionSubDepartment;
  sequenceOrder: number;
  completionPercentage: number;
};

export type SetProductProductionRoutesDto = {
  routes: CreateProductProductionRouteDto[];
};
