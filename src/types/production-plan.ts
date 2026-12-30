import type { ProductionPlanBatchState } from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import type { ProductDimension } from "@/types/product";

/** Completed over planned quantity for one unit of measurement. */
export type ProductionPlanProgressPart = {
  unit: MaterialUnit;
  completed: number;
  total: number;
};

export type ProductionPlanCategoryColumn = {
  id: string;
  title: string;
  legacyCode: string;
};

export type ProductionPlanBoardRow = {
  id: string;
  batchNumber: number;
  contractId: string;
  reviewNumber: string;
  customerId: string;
  customerName: string;
  plannedDeliveryDate: string | null;
  weekNumber: number | null;
  completedPercent: number;
  notes: string | null;
  currentAction: string | null;
  state: ProductionPlanBatchState;
  overdue: boolean;
  cancelledAt: string | null;
  cancellationReason: string | null;
  cancelledByUser: { id: string; name: string } | null;
  products: Record<string, ProductionPlanProgressPart[]>;
  materials: Record<string, ProductionPlanProgressPart[]>;
  /** Counts plan rows (units and material lines), not material quantities. */
  grandTotal: { completed: number; total: number };
};

export type ProductionPlanBoard = {
  planId: string;
  department: ProductionSubDepartment;
  columns: {
    products: ProductionPlanCategoryColumn[];
    materials: ProductionPlanCategoryColumn[];
  };
  rows: ProductionPlanBoardRow[];
};

export type ProductionPlanBatchUnitItem = {
  id: string;
  productUnitId: string;
  serialNumber: string;
  productionFinishedAt: string | null;
  contractItemId: string;
  contractItemTitle: string | null;
  productDimension: Pick<ProductDimension, "length" | "depth" | "diameter" | "height"> | null;
  productTitle: string;
  productCode: string;
  categoryId: string;
  categoryTitle: string;
  categoryLegacyCode: string;
  completedAt: string | null;
  completedByUser: { id: string; name: string } | null;
  cancelledAt: string | null;
  cancelledByUser: { id: string; name: string } | null;
  carriedOverAt: string | null;
  notes: string | null;
};

export type ProductionPlanBatchMaterialItem = {
  id: string;
  contractItemId: string;
  contractItemTitle: string | null;
  materialCode: string;
  materialTitle: string;
  categoryId: string;
  categoryTitle: string;
  categoryLegacyCode: string;
  quantity: number;
  completedQuantity: number | null;
  unitOfMeasurementSelected: MaterialUnit;
  completedAt: string | null;
  completedByUser: { id: string; name: string } | null;
  cancelledAt: string | null;
  cancelledByUser: { id: string; name: string } | null;
  carriedOverAt: string | null;
  notes: string | null;
};

export type ProductionPlanBatchDetailed = {
  id: string;
  planId: string;
  department: ProductionSubDepartment;
  batchNumber: number;
  contractId: string;
  reviewNumber: string;
  customerId: string;
  customerName: string;
  plannedDeliveryDate: string | null;
  currentAction: string | null;
  notes: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  cancelledByUser: { id: string; name: string } | null;
  createdAt: string;
  createdByUser: { id: string; name: string } | null;
  items: ProductionPlanBatchUnitItem[];
  materialItems: ProductionPlanBatchMaterialItem[];
};

export type ProductionPlanContractLookup = {
  id: string;
  code: string;
  legacyNumber: string | null;
  reviewNumber: string;
  customerName: string;
};

export type ProductionPlanEligible = {
  contract: {
    id: string;
    reviewNumber: string;
    customerName: string;
  };
  units: {
    id: string;
    serialNumber: string;
    contractItemId: string;
    contractItemTitle: string | null;
    productDimension: Pick<ProductDimension, "length" | "depth" | "diameter" | "height">;
    productCode: string;
    productTitle: string;
    categoryId: string;
    categoryTitle: string;
    categoryLegacyCode: string;
    alreadyPlanned: boolean;
  }[];
  materials: {
    contractItemId: string;
    contractItemTitle: string | null;
    materialCode: string;
    materialTitle: string;
    categoryId: string;
    categoryTitle: string;
    categoryLegacyCode: string;
    unitOfMeasurementSelected: MaterialUnit;
    remainingQuantity: number;
  }[];
};

export type CreateProductionPlanBatchDto = {
  department: ProductionSubDepartment;
  contractId: string;
  plannedDeliveryDate: string | null;
  currentAction: string | null;
  notes: string | null;
  unitIds: string[];
  materialItems: {
    contractItemId: string;
    quantity: number;
    unitOfMeasurementSelected: MaterialUnit;
    notes: string | null;
  }[];
};

export type UpdateProductionPlanCurrentActionDto = {
  currentAction: string | null;
};

export type UpdateProductionPlanDeliveryDateDto = {
  plannedDeliveryDate: string | null;
};

export type UpdateProductionPlanNotesDto = {
  notes: string | null;
};

export type ProductionPlanItemAction = "complete" | "cancel";

export type UpdateProductionPlanItemsDto = {
  items: {
    id: string;
    notes?: string | null;
  }[];
  materialItems: {
    id: string;
    action?: ProductionPlanItemAction | null;
    completedQuantity?: number | null;
    notes?: string | null;
  }[];
};

export type ProductionPlanUnitItemIdsDto = {
  itemIds: string[];
};

export type CarryOverProductionPlanBatchDto = {
  plannedDeliveryDate: string | null;
  notes: string | null;
  materialProgress?: { id: string; completedQuantity: number }[];
};

export type CancelProductionPlanBatchDto = {
  cancellationReason: string;
};
