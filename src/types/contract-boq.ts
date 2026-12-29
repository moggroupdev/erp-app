import type { ContractBoqSkipReason } from "@/lib/constants/enums/derived/contract-boq-skip-reasons";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";

export type ContractBoqItem = {
  contractItemId: string;
  quantity: number;
};

/** `quantity` is in the material's base unit. */
export type ContractBoqLine = {
  materialCode: string;
  materialTitle: string;
  unitOfMeasurement: MaterialUnit;
  quantity: number;
};

export type ContractBoqGroup = {
  department: ProductionSubDepartment | null;
  lines: ContractBoqLine[];
};

export type ContractBoqSkipped = {
  contractItemId: string;
  title: string;
  productCode: string;
  reason: ContractBoqSkipReason;
};

export type ContractBoq = {
  groups: ContractBoqGroup[];
  totals: ContractBoqLine[];
  skipped: ContractBoqSkipped[];
};
