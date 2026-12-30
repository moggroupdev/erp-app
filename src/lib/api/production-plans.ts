import type { PrivateRequest } from "@/types/api";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import type {
  CancelProductionPlanBatchDto,
  CarryOverProductionPlanBatchDto,
  CreateProductionPlanBatchDto,
  ProductionPlanBatchDetailed,
  ProductionPlanUnitItemIdsDto,
  ProductionPlanBoard,
  ProductionPlanContractLookup,
  ProductionPlanEligible,
  UpdateProductionPlanCurrentActionDto,
  UpdateProductionPlanDeliveryDateDto,
  UpdateProductionPlanItemsDto,
  UpdateProductionPlanNotesDto,
} from "@/types/production-plan";
import type { ProductionPlanBatchStatusFilter } from "@/lib/constants/enums/derived/production-plan-batch-statuses";
import { toDayBoundary } from "@/lib/helpers/datetime-picker";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";

/** `from` / `to` are `YYYY-MM-DD` planned delivery dates, both inclusive. */
export type ProductionPlanBoardFilters = {
  status: ProductionPlanBatchStatusFilter;
  from: string | null;
  to: string | null;
};

const productionPlansApi = {
  async getBoard({
    privateRequest,
    department,
    filters,
    signal,
  }: {
    privateRequest: PrivateRequest;
    department: ProductionSubDepartment;
    filters: ProductionPlanBoardFilters;
    signal?: AbortSignal;
  }) {
    return await privateRequest<ProductionPlanBoard>({
      url: "production-plans/board",
      params: removeEmptyParams({
        department,
        status: filters.status,
        from: toDayBoundary(filters.from, "start"),
        to: toDayBoundary(filters.to, "end"),
      }),
      signal,
    });
  },

  async getBatch({ privateRequest, id, signal }: { privateRequest: PrivateRequest; id: string; signal?: AbortSignal }) {
    return await privateRequest<ProductionPlanBatchDetailed>({ url: `production-plans/batches/${id}`, signal });
  },

  async getEligible({
    privateRequest,
    department,
    contractId,
    signal,
  }: {
    privateRequest: PrivateRequest;
    department: ProductionSubDepartment;
    contractId: string;
    signal?: AbortSignal;
  }) {
    return await privateRequest<ProductionPlanEligible>({
      url: "production-plans/eligible",
      params: { department, contractId },
      signal,
    });
  },

  async lookupContracts({
    privateRequest,
    keyword,
    signal,
  }: {
    privateRequest: PrivateRequest;
    keyword?: string;
    signal?: AbortSignal;
  }) {
    return await privateRequest<ProductionPlanContractLookup[]>({
      url: "production-plans/contracts",
      params: { keyword },
      signal,
    });
  },

  async createBatch({ privateRequest, dto }: { privateRequest: PrivateRequest; dto: CreateProductionPlanBatchDto }) {
    return await privateRequest<{ id: string; reviewNumber: string }>({
      url: "production-plans/batches",
      method: "POST",
      data: dto,
    });
  },

  async updateCurrentAction({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: UpdateProductionPlanCurrentActionDto;
  }) {
    return await privateRequest<{ id: string }>({
      url: `production-plans/batches/${id}/current-action`,
      method: "PATCH",
      data: dto,
    });
  },

  async updateDeliveryDate({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: UpdateProductionPlanDeliveryDateDto;
  }) {
    return await privateRequest<{ id: string }>({
      url: `production-plans/batches/${id}/delivery-date`,
      method: "PATCH",
      data: dto,
    });
  },

  async updateNotes({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: UpdateProductionPlanNotesDto;
  }) {
    return await privateRequest<{ id: string }>({
      url: `production-plans/batches/${id}/notes`,
      method: "PATCH",
      data: dto,
    });
  },

  async updateItems({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: UpdateProductionPlanItemsDto;
  }) {
    return await privateRequest<ProductionPlanBatchDetailed>({
      url: `production-plans/batches/${id}/items`,
      method: "PATCH",
      data: dto,
    });
  },

  async completeUnits({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: ProductionPlanUnitItemIdsDto;
  }) {
    return await privateRequest<ProductionPlanBatchDetailed>({
      url: `production-plans/batches/${id}/units/complete`,
      method: "POST",
      data: dto,
    });
  },

  async cancelUnits({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: ProductionPlanUnitItemIdsDto;
  }) {
    return await privateRequest<ProductionPlanBatchDetailed>({
      url: `production-plans/batches/${id}/units/cancel`,
      method: "POST",
      data: dto,
    });
  },

  async carryOver({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: CarryOverProductionPlanBatchDto;
  }) {
    return await privateRequest<{ id: string }>({
      url: `production-plans/batches/${id}/carry-over`,
      method: "POST",
      data: dto,
    });
  },

  async cancelBatch({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: CancelProductionPlanBatchDto;
  }) {
    return await privateRequest<{ id: string }>({
      url: `production-plans/batches/${id}/cancel`,
      method: "POST",
      data: dto,
    });
  },
};

export default productionPlansApi;
