import type { ProductBomStatus } from "@/lib/constants/enums/product-bom-status";

export type ProductionBomFollowUpOverview = {
  totalDimensions: number;
  draftCount: number;
  inReviewCount: number;
  readyCount: number;
  readyPercent: number;
  emptyBomCount: number;
  standardCount: number;
  nonStandardCount: number;
};

export type ProductionBomFollowUpByCategory = {
  mainCategoryId: string;
  mainCategoryTitle: string;
  draftCount: number;
  inReviewCount: number;
  readyCount: number;
  productCount: number;
  dimensionCount: number;
};

export type ProductionBomFollowUpDimension = {
  dimensionId: string;
  productCode: string;
  productTitle: string;
  mainCategoryId: string;
  mainCategoryTitle: string;
  subCategoryId: string;
  subCategoryTitle: string;
  length: number | null;
  depth: number | null;
  diameter: number | null;
  height: number;
  isStandard: boolean;
  bomStatus: ProductBomStatus;
  activeLineCount: number;
  coveredDepartmentCount: number;
};

export type ProductionBomFollowUpReport = {
  overview: ProductionBomFollowUpOverview;
  byCategory: ProductionBomFollowUpByCategory[];
  dimensions: ProductionBomFollowUpDimension[];
};
