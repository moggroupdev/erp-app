import type { PrivateRequest } from "@/types/api";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import type {
  CancelProductionPlanBatchDto,
  CarryOverProductionPlanBatchDto,
  CreateProductionPlanBatchDto,
  ProductionPlanBatchDetailed,
  ProductionPlanBoard,
  ProductionPlanContractLookup,
  ProductionPlanEligible,
  UpdateProductionPlanBatchDto,
  UpdateProductionPlanItemsDto,
} from "@/types/production-plan";

const productionPlansApi = {
  async getBoard({
    privateRequest,
    department,
    signal,
  }: {
    privateRequest: PrivateRequest;
    department: ProductionSubDepartment;
    signal?: AbortSignal;
  }) {
    return await privateRequest<ProductionPlanBoard>({
      url: "production-plans/board",
      params: { department },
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

  async updateBatch({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: UpdateProductionPlanBatchDto;
  }) {
    return await privateRequest<{ id: string }>({
      url: `production-plans/batches/${id}`,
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

  async clearProductionFinished({
    privateRequest,
    productUnitId,
  }: {
    privateRequest: PrivateRequest;
    productUnitId: string;
  }) {
    return await privateRequest<{ id: string; productionFinishedAt: null }>({
      url: `production-plans/units/${productUnitId}/clear-production-finished`,
      method: "PATCH",
    });
  },
};

export default productionPlansApi;
