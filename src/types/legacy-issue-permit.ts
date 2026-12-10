import type { LegacyIssuePermitMaintenanceOrderType } from "@/lib/constants/enums/legacy-issue-permit-maintenance-order-types";
import type { LegacyIssuePermitType } from "@/lib/constants/enums/legacy-issue-permit-types";
import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";

export type LegacyIssuePermit = {
  id: string;
  issuePermitNumber: string;
  issueOrderNumber: string | null;
  issueOrderDate: Date | null;
  date: Date;
  creatorId: string;
  productionSubDepartment: ProductionSubDepartment | null;
  permitType: LegacyIssuePermitType;
  contractNumber: string | null;
  maintenanceOrderNumber: string | null;
  maintenanceOrderType: LegacyIssuePermitMaintenanceOrderType | null;
  customerId: string | null;
  hasMultipleCustomers: boolean;
  isSst: boolean;
  isCancelled: boolean;
  cancellationReason: string | null;
  cancelledBy: string | null;
  notes: string | null;
  createdAt: Date;
  createdBy: string;
};

export type LegacyIssuePermitItem = {
  id: string;
  issuePermitId: string;
  sequenceOrder: number;
  materialCode: string | null;
  unitOfMeasurementSelected: MaterialUnit | null;
  quantity: number | null;
  notes: string | null;
};

export type LegacyIssuePermitItemDetailed = LegacyIssuePermitItem & {
  material: {
    code: string;
    title: string;
    materialType: MaterialType;
    unitOfMeasurement: MaterialUnit;
    subCategoryId: string;
  } | null;
};

export type LegacyIssuePermitDetailed = Omit<
  LegacyIssuePermit,
  "creatorId" | "createdBy" | "customerId" | "cancelledBy"
> & {
  creator: { id: string; name: string };
  createdBy: { id: string; name: string };
  cancelledByUser: { id: string; name: string } | null;
  customer: { id: string; code: string; name: string } | null;
  items: LegacyIssuePermitItemDetailed[];
};

export type LegacyIssuePermitNeighbor = {
  id: string;
  issuePermitNumber: string;
  isSst: boolean;
};

export type LegacyIssuePermitNeighbors = {
  previous: LegacyIssuePermitNeighbor | null;
  next: LegacyIssuePermitNeighbor | null;
};

/** Shared filters for legacy issue permit print endpoints. */
export type LegacyIssuePermitPrintFilters = {
  from?: string;
  to?: string;
  permitType?: LegacyIssuePermitType;
  productionSubDepartment?: ProductionSubDepartment;
  isSst?: boolean;
  isCancelled?: boolean;
  customerId?: string;
  creatorId?: string;
};

/** Flat row from `GET /legacy-issue-permits/items-with-notes` for print. */
export type LegacyIssuePermitNotedItem = {
  itemId: string;
  sequenceOrder: number;
  notes: string;
  materialCode: string | null;
  materialTitle: string | null;
  unitOfMeasurementSelected: MaterialUnit | null;
  quantity: number | null;
  issuePermitId: string;
  issuePermitNumber: string;
  date: Date;
  isSst: boolean;
  isCancelled: boolean;
  permitType: LegacyIssuePermitType;
};

/** Header row from `GET /legacy-issue-permits/with-empty-items` for print. */
export type LegacyIssuePermitWithEmptyItems = {
  id: string;
  issuePermitNumber: string;
  date: Date;
  permitType: LegacyIssuePermitType;
  productionSubDepartment: ProductionSubDepartment | null;
  contractNumber: string | null;
  maintenanceOrderNumber: string | null;
  hasMultipleCustomers: boolean;
  customer: { id: string; code: string; name: string } | null;
  isSst: boolean;
  isCancelled: boolean;
  notes: string | null;
  emptyItemCount: number;
};

/** Basic header from `GET /legacy-issue-permits/sst-header` for SST create fill. */
export type LegacyIssuePermitSstHeader = {
  issuePermitNumber: string;
  date: Date | string;
  issueOrderNumber: string | null;
  issueOrderDate: Date | string | null;
  productionSubDepartment: ProductionSubDepartment | null;
  permitType: LegacyIssuePermitType;
  creator: { id: string; name: string };
};

// ==================== DTOs ====================

export type CreateLegacyIssuePermitItemDto = {
  materialCode: string | null;
  unitOfMeasurementSelected: MaterialUnit | null;
  quantity: number | null;
  notes: string | null;
};

export type CreateLegacyIssuePermitDto = {
  issuePermitNumber: string;
  issueOrderNumber: string | null;
  issueOrderDate: string | null;
  date: string;
  creatorId: string;
  productionSubDepartment: ProductionSubDepartment | null;
  permitType: LegacyIssuePermitType;
  contractNumber: string | null;
  maintenanceOrderNumber: string | null;
  maintenanceOrderType: LegacyIssuePermitMaintenanceOrderType | null;
  customerId: string | null;
  hasMultipleCustomers?: boolean;
  isSst?: boolean;
  notes: string | null;
  items: CreateLegacyIssuePermitItemDto[];
};

export type UpdateLegacyIssuePermitDto = Partial<Omit<CreateLegacyIssuePermitDto, "items">>;

export type UpdateLegacyIssuePermitItemDto = Partial<CreateLegacyIssuePermitItemDto>;

export type CancelLegacyIssuePermitDto = {
  cancellationReason: string;
};

export type ReorderLegacyIssuePermitItemsDto = {
  itemIds: string[];
};
