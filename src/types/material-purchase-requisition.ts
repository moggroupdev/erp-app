import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import type { ApprovalDecision } from "@/lib/constants/enums/approval-decisions";
import type { MaterialUnitConversionSummary } from "@/types/material";

type UserRef = { id: string; name: string };

type RequisitionMaterial = {
  code: string;
  title: string;
  materialType: MaterialType;
  unitOfMeasurement: MaterialUnit;
  subCategoryId: string;
  unitConversions: MaterialUnitConversionSummary[];
};

type ApprovalGateFields<P extends string> = {
  [K in `${P}Decision`]: ApprovalDecision;
} & {
  [K in `${P}DecidedAt`]: Date | null;
} & {
  [K in `${P}DecidedBy`]: string | null;
} & {
  [K in `${P}DecisionReason`]: string | null;
};

// =============== Material Purchase Requisitions ===============

export type MaterialPurchaseRequisition = {
  id: string;
  code: string;
  /** When true, requisition is for stock (no production department). */
  forStock: boolean;
  productionSubDepartment: ProductionSubDepartment | null;
  productionSubDepartmentManagerId: string | null;
  notes: string | null;
  /** Historical requisition from before go-live; read-only and excluded from live demand. */
  isPreGoLive: boolean;
  createdAt: Date;
  createdBy: string;
} & ApprovalGateFields<"planning"> &
  ApprovalGateFields<"inventoryControl"> &
  ApprovalGateFields<"manager">;

export type MaterialPurchaseRequisitionListItem = Omit<
  MaterialPurchaseRequisition,
  "createdBy" | "productionSubDepartmentManagerId"
> & {
  createdBy: UserRef;
};

export type MaterialPurchaseRequisitionItem = {
  id: string;
  materialPurchaseRequisitionId: string;
  materialCode: string;
  unitOfMeasurementSelected: MaterialUnit;
  quantityRequested: number;
  notes: string | null;
};

export type MaterialPurchaseRequisitionItemDetailed = MaterialPurchaseRequisitionItem & {
  material: RequisitionMaterial;
  unitPrice: number;
  quantity: number;
  minimumStock: number | null;
  lastPurchasePrice: number | null;
  lastPurchaseDate: Date | null;
  lastPurchaseVendor: string | null;
  /** Remaining = requested − allocated to MPOs (line unit). Used for create-order gating/prefill. */
  quantityRemaining: number;
};

export type MaterialPurchaseRequisitionDetailed = Omit<
  MaterialPurchaseRequisition,
  "createdBy" | "productionSubDepartmentManagerId" | "planningDecidedBy" | "inventoryControlDecidedBy" | "managerDecidedBy"
> & {
  createdBy: UserRef;
  productionSubDepartmentManager: UserRef | null;
  planningDecidedBy: UserRef | null;
  inventoryControlDecidedBy: UserRef | null;
  managerDecidedBy: UserRef | null;
  items: MaterialPurchaseRequisitionItemDetailed[];
};

/** Open (fully approved, remaining > 0) requisition lines for MPO allocation picker. */
export type MaterialPurchaseRequisitionOpenItem = {
  requisitionItemId: string;
  requisitionId: string;
  requisitionCode: string;
  forStock: boolean;
  productionSubDepartment: ProductionSubDepartment | null;
  materialCode: string;
  materialTitle: string;
  materialType: MaterialType;
  unitOfMeasurement: MaterialUnit;
  unitConversions: MaterialUnitConversionSummary[];
  unitOfMeasurementSelected: MaterialUnit;
  quantityRequested: number;
  quantityAllocated: number;
  quantityRemaining: number;
};

// ==================== DTOs ====================

export type CreateMaterialPurchaseRequisitionItemDto = {
  materialCode: string;
  unitOfMeasurementSelected: MaterialUnit;
  quantityRequested: number;
  notes: string | null;
};

export type CreateMaterialPurchaseRequisitionDto = {
  forStock?: boolean;
  productionSubDepartment?: ProductionSubDepartment | null;
  notes: string | null;
  items: CreateMaterialPurchaseRequisitionItemDto[];
};

export type UpdateMaterialPurchaseRequisitionDto = Partial<Omit<CreateMaterialPurchaseRequisitionDto, "items">>;

export type UpdateMaterialPurchaseRequisitionItemDto = Partial<CreateMaterialPurchaseRequisitionItemDto>;

export type RejectMaterialPurchaseRequisitionDto = {
  reason: string;
};
