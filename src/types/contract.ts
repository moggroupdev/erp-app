import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductBomStatus } from "@/lib/constants/enums/product-bom-status";
import type { MaterialUnitConversionSummary } from "@/types/material";

export type ContractListItem = {
  id: string;
  code: string;
  legacyNumber: string | null;
  legacyWorkOrderNumber: string | null;
  customerId: string;
  deliveryTime: string | null;
  totalAmount: number | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  notes: string | null;
  createdAt: string;
  customer: { id: string; code: string; name: string };
  createdBy: { id: string; name: string };
};

export type ContractProductDimension = {
  id: string;
  length: number | null;
  depth: number | null;
  diameter: number | null;
  height: number;
};

export type ProductContractReviewListItem = ContractListItem & {
  productDimensions: ContractProductDimension[];
};

export type ContractProductUnit = {
  id: string;
  serialNumber: string;
  supplierSerialNumber: string | null;
  productionFinishedAt: string | null;
  receivedAt: string | null;
  deliveredAt: string | null;
  installedAt: string | null;
  customerReceivedAt: string | null;
  warrantyStartedAt: string | null;
  notes: string | null;
  cancelledAt: string | null;
  isInUse: boolean;
};

type ContractItemBase = {
  id: string;
  title: string | null;
  notes: string | null;
  unitPrice: number | null;
  quantity: number;
  cancelledAt: string | null;
  cancellationReason: string | null;
  isInUse: boolean;
};

export type ContractProductItem = ContractItemBase & {
  itemType: "product";
  productCode: string;
  product: { code: string; title: string };
  productDimension: ContractProductDimension & { bomStatus: ProductBomStatus };
  materialCode: null;
  material: null;
  unitOfMeasurementSelected: null;
  productUnits: ContractProductUnit[];
};

export type ContractMaterialItem = ContractItemBase & {
  itemType: "material";
  productCode: null;
  product: null;
  productDimension: null;
  materialCode: string;
  material: {
    code: string;
    title: string;
    unitOfMeasurement: MaterialUnit;
    materialType: MaterialType;
    unitConversions: MaterialUnitConversionSummary[];
  };
  unitOfMeasurementSelected: MaterialUnit;
  productUnits: [];
  quantityReceived: number;
  quantityRemaining: number;
};

export type ContractItem = ContractProductItem | ContractMaterialItem;

export type CreateLegacyContractUnitDto = {
  serialNumber: string;
  supplierSerialNumber: string | null;
  productionFinishedAt: string | null;
};

export type CreateLegacyContractProductItemDto = {
  itemType: "product";
  productDimensionId: string;
  title: string | null;
  unitPrice: number | null;
  quantity: number;
  notes: string | null;
  units: CreateLegacyContractUnitDto[];
};

export type CreateLegacyContractMaterialItemDto = {
  itemType: "material";
  materialCode: string;
  unitOfMeasurementSelected: MaterialUnit;
  title: string | null;
  unitPrice: number | null;
  quantity: number;
  notes: string | null;
};

export type CreateLegacyContractItemDto = CreateLegacyContractProductItemDto | CreateLegacyContractMaterialItemDto;

export type CreateLegacyContractDto = {
  customerId: string;
  legacyNumber: string;
  legacyWorkOrderNumber: string;
  createdAt: string;
  startedAt: string;
  deliveryTime: string;
  items: CreateLegacyContractItemDto[];
};

export type UpdateLegacyContractUnitDto = CreateLegacyContractUnitDto & {
  id?: string;
};

export type UpdateLegacyContractProductItemDto = Omit<CreateLegacyContractProductItemDto, "units"> & {
  id?: string;
  units: UpdateLegacyContractUnitDto[];
};

export type UpdateLegacyContractMaterialItemDto = CreateLegacyContractMaterialItemDto & {
  id?: string;
};

export type UpdateLegacyContractItemDto = UpdateLegacyContractProductItemDto | UpdateLegacyContractMaterialItemDto;

export type UpdateLegacyContractDto = Omit<CreateLegacyContractDto, "items"> & {
  items: UpdateLegacyContractItemDto[];
};

export type UpdateLegacyContractLineDto =
  | Omit<UpdateLegacyContractProductItemDto, "id">
  | Omit<UpdateLegacyContractMaterialItemDto, "id">;

export type ValidateLegacyContractDto = Omit<CreateLegacyContractDto, "items"> & {
  contractId?: string;
};

export type ValidateLegacyContractItemsDto = {
  items: Array<
    | { itemType: "product"; productDimensionId: string }
    | {
        itemType: "material";
        materialCode: string;
        unitOfMeasurementSelected: MaterialUnit;
      }
  >;
};

export type ValidateLegacyContractUnitsDto = {
  contractId?: string;
  items: CreateLegacyContractItemDto[];
};

export type ValidateUpdateLegacyContractUnitsDto = {
  contractId?: string;
  items: UpdateLegacyContractItemDto[];
};

export type CreatedLegacyContract = {
  id: string;
  code: string;
};

export type CancelContractDto = {
  cancellationReason: string;
  cancelUnitsAndPlans: boolean;
};

export type ContractDetailed = {
  id: string;
  code: string;
  legacyNumber: string | null;
  legacyWorkOrderNumber: string | null;
  deliveryTime: string | null;
  totalAmount: number | null;
  discountPct: number | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  notes: string | null;
  createdAt: string;
  customer: { id: string; code: string; name: string };
  deliveryAddress: {
    id: string;
    addressLine: string | null;
    cityId: string | null;
    countryId: string;
  } | null;
  createdBy: { id: string; name: string };
  cancelledByUser: { id: string; name: string } | null;
  inquiry: { id: string; status: string } | null;
  preview: { id: string; scheduledAt: string } | null;
  offer: { id: string; status: string } | null;
  items: ContractItem[];
};
