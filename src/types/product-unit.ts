import type { ProductUnitState } from "@/lib/constants/enums/derived/product-unit-states";
import type { WarrantyStatus } from "@/lib/constants/enums/derived/warranty-statuses";
import type { ContractProductDimension } from "@/types/contract";

export type ProductUnitReception = {
  id: string;
  code: string;
  legacyNumber: string | null;
  receivedAt: string;
  notes: string | null;
};

type ProductUnitBase = {
  id: string;
  serialNumber: string;
  supplierSerialNumber: string | null;
  customerReceivedAt: string | null;
  warrantyStartedAt: string | null;
  /** Derived on the server: `warrantyStartedAt` plus one year. */
  warrantyEndsAt: string | null;
  warrantyStatus: WarrantyStatus;
  cancelledAt: string | null;
  state: ProductUnitState;
  notes: string | null;
  createdAt: string;
  product: { code: string; title: string };
  productDimension: ContractProductDimension;
  customer: { id: string; code: string; name: string };
  reception: ProductUnitReception | null;
};

export type ProductUnitListItem = ProductUnitBase & {
  contractItem: { id: string; title: string | null };
  contract: { id: string; code: string; legacyNumber: string | null };
};

export type ProductUnitDetailed = Omit<ProductUnitBase, "customer"> & {
  createdBy: { id: string; name: string };
  contractItem: {
    id: string;
    title: string | null;
    notes: string | null;
    quantity: number;
    cancelledAt: string | null;
    cancellationReason: string | null;
    previousVersionId: string | null;
    nextVersions: { id: string; cancelledAt: string | null }[];
  };
  contract: {
    id: string;
    code: string;
    legacyNumber: string | null;
    legacyWorkOrderNumber: string | null;
    startedAt: string | null;
    completedAt: string | null;
    cancelledAt: string | null;
    deliveryTime: string | null;
    deliveryAddress: { id: string; addressLine: string | null; cityId: string | null; countryId: string } | null;
  };
  customer: { id: string; code: string; name: string; phone: string | null };
};
