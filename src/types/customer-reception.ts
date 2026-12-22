import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";

export type CreateCustomerReceptionProductItemDto = {
  productUnitId: string;
  notes: string | null;
};

export type CreateCustomerReceptionMaterialItemDto = {
  contractItemId: string;
  quantity: number;
  unitOfMeasurementSelected: MaterialUnit;
  notes: string | null;
};

export type CreateCustomerReceptionDto = {
  contractId: string;
  legacyNumber: string;
  receivedAt: string;
  notes: string | null;
  items: CreateCustomerReceptionProductItemDto[];
  materialItems: CreateCustomerReceptionMaterialItemDto[];
};

export type UpdateCustomerReceptionDto = {
  receivedAt: string;
  notes: string | null;
  items: CreateCustomerReceptionProductItemDto[];
  materialItems: CreateCustomerReceptionMaterialItemDto[];
};

export type CustomerReceptionListItem = {
  id: string;
  code: string;
  contractId: string;
  deliveryId: string | null;
  installationId: string | null;
  receivedAt: string;
  legacyNumber: string | null;
  notes: string | null;
  createdAt: string;
  contract: { id: string; code: string; legacyNumber: string | null };
  customer: { id: string; code: string; name: string };
  delivery: { id: string; code: string } | null;
  installation: { id: string; code: string } | null;
  createdBy: { id: string; name: string };
};

export type CustomerReceptionProductItem = {
  id: string;
  notes: string | null;
  productUnitId: string;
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
  returned: boolean;
};

export type CustomerReceptionMaterialItem = {
  id: string;
  quantity: number;
  unitOfMeasurementSelected: MaterialUnit;
  notes: string | null;
  contractItemId: string;
  title: string | null;
  material: {
    code: string;
    title: string;
    unitOfMeasurement: MaterialUnit;
    materialType: MaterialType;
  };
  quantityReturned: number;
};

export type CustomerReceptionDetailed = {
  id: string;
  code: string;
  contractId: string;
  deliveryId: string | null;
  installationId: string | null;
  receivedAt: string;
  legacyNumber: string | null;
  notes: string | null;
  createdAt: string;
  contract: { id: string; code: string; legacyNumber: string | null };
  customer: { id: string; code: string; name: string };
  delivery: { id: string; code: string } | null;
  installation: { id: string; code: string } | null;
  createdBy: { id: string; name: string };
  items: CustomerReceptionProductItem[];
  materialItems: CustomerReceptionMaterialItem[];
};
