import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { MaterialUnitConversionSummary } from "@/types/material";

export type CreateCustomerReturnProductItemDto = {
  customerReceptionItemId: string;
  notes: string | null;
};

export type CreateCustomerReturnMaterialItemDto = {
  customerReceptionMaterialItemId: string;
  quantity: number;
  unitOfMeasurementSelected: MaterialUnit;
  notes: string | null;
};

export type CreateCustomerReturnDto = {
  contractId: string;
  returnedAt: string;
  notes: string | null;
  items: CreateCustomerReturnProductItemDto[];
  materialItems: CreateCustomerReturnMaterialItemDto[];
};

export type UpdateCustomerReturnDto = {
  returnedAt: string;
  notes: string | null;
  items: CreateCustomerReturnProductItemDto[];
  materialItems: CreateCustomerReturnMaterialItemDto[];
};

export type CustomerReturnReceptionRef = {
  id: string;
  code: string;
  legacyNumber: string | null;
  receivedAt: string;
};

export type CustomerReturnListItem = {
  id: string;
  code: string;
  contractId: string;
  returnedAt: string;
  notes: string | null;
  createdAt: string;
  contract: { id: string; code: string; legacyNumber: string | null };
  customer: { id: string; code: string; name: string };
  createdBy: { id: string; name: string };
};

export type CustomerReturnProductItem = {
  id: string;
  notes: string | null;
  customerReceptionItemId: string;
  productUnitId: string;
  reception: CustomerReturnReceptionRef;
  contractItemId: string;
  title: string | null;
  serialNumber: string;
  supplierSerialNumber: string | null;
  product: { code: string; title: string };
  productDimension: {
    id: string;
    length: number | null;
    depth: number | null;
    diameter: number | null;
    height: number;
  };
};

export type CustomerReturnMaterialItem = {
  id: string;
  quantity: number;
  unitOfMeasurementSelected: MaterialUnit;
  notes: string | null;
  customerReceptionMaterialItemId: string;
  reception: CustomerReturnReceptionRef;
  contractItemId: string;
  title: string | null;
  material: {
    code: string;
    title: string;
    unitOfMeasurement: MaterialUnit;
    materialType: MaterialType;
  };
};

export type CustomerReturnDetailed = {
  id: string;
  code: string;
  contractId: string;
  returnedAt: string;
  notes: string | null;
  createdAt: string;
  createdBy: { id: string; name: string };
  contract: { id: string; code: string; legacyNumber: string | null };
  customer: { id: string; code: string; name: string };
  items: CustomerReturnProductItem[];
  materialItems: CustomerReturnMaterialItem[];
};

export type CustomerReturnableProductItem = {
  customerReceptionItemId: string;
  productUnitId: string;
  reception: CustomerReturnReceptionRef;
  contractItemId: string;
  title: string | null;
  serialNumber: string;
  supplierSerialNumber: string | null;
  product: { code: string; title: string };
  productDimension: {
    id: string;
    length: number | null;
    depth: number | null;
    diameter: number | null;
    height: number;
  };
};

export type CustomerReturnableMaterialItem = {
  customerReceptionMaterialItemId: string;
  reception: CustomerReturnReceptionRef;
  contractItemId: string;
  title: string | null;
  receivedQuantity: number;
  remainingQuantity: number;
  unitOfMeasurementSelected: MaterialUnit;
  material: {
    code: string;
    title: string;
    unitOfMeasurement: MaterialUnit;
    materialType: MaterialType;
    unitConversions: MaterialUnitConversionSummary[];
  };
};

export type CustomerReturnable = {
  items: CustomerReturnableProductItem[];
  materialItems: CustomerReturnableMaterialItem[];
};
