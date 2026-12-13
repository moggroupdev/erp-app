import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";

export type CustomerReceptionListItem = {
  id: string;
  code: string;
  customerId: string;
  deliveryId: string | null;
  installationId: string | null;
  receivedAt: string;
  notes: string | null;
  createdAt: string;
  customer: { id: string; code: string; name: string };
  delivery: { id: string; code: string } | null;
  installation: { id: string; code: string } | null;
  createdBy: { id: string; name: string };
};

export type CustomerReceptionProductItem = {
  id: string;
  notes: string | null;
  productUnitId: string;
  serialNumber: string;
  supplierSerialNumber: string | null;
  contract: { id: string; code: string };
  product: { code: string; title: string };
  productDimension: {
    id: string;
    length: number | null;
    depth: number | null;
    diameter: number | null;
    height: number;
  };
};

export type CustomerReceptionMaterialItem = {
  id: string;
  quantity: number;
  unitOfMeasurementSelected: MaterialUnit;
  notes: string | null;
  contractItemId: string;
  contract: { id: string; code: string };
  material: {
    code: string;
    title: string;
    unitOfMeasurement: MaterialUnit;
    materialType: MaterialType;
  };
};

export type CustomerReceptionDetailed = {
  id: string;
  code: string;
  customerId: string;
  deliveryId: string | null;
  installationId: string | null;
  receivedAt: string;
  notes: string | null;
  createdAt: string;
  customer: { id: string; code: string; name: string };
  delivery: { id: string; code: string } | null;
  installation: { id: string; code: string } | null;
  createdBy: { id: string; name: string };
  items: CustomerReceptionProductItem[];
  materialItems: CustomerReceptionMaterialItem[];
};
