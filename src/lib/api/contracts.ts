import type { PrivateRequest, Dictionary } from "@/types/api";
import type { PaginatedData } from "@/types/global";
import type {
  ContractDetailed,
  ContractListItem,
  ProductContractReviewListItem,
  CreatedLegacyContract,
  CancelContractDto,
  CreateLegacyContractDto,
  UpdateLegacyContractDto,
  UpdateLegacyContractLineDto,
  ValidateLegacyContractDto,
  ValidateLegacyContractItemsDto,
  ValidateLegacyContractUnitsDto,
  ValidateUpdateLegacyContractUnitsDto,
} from "@/types/contract";
import type { ContractBoq, ContractBoqItem } from "@/types/contract-boq";

const contractsApi = {
  async list({
    privateRequest,
    params,
    signal,
  }: {
    privateRequest: PrivateRequest;
    params: Dictionary;
    signal: AbortSignal;
  }) {
    return await privateRequest<PaginatedData<ContractListItem>>({ url: "contracts", params, signal });
  },

  async listByProduct({
    privateRequest,
    code,
    params,
    signal,
  }: {
    privateRequest: PrivateRequest;
    code: string;
    params: Dictionary;
    signal: AbortSignal;
  }) {
    return await privateRequest<PaginatedData<ProductContractReviewListItem>>({
      url: `contracts/by-product/${encodeURIComponent(code)}`,
      params,
      signal,
    });
  },

  async listByMaterial({
    privateRequest,
    code,
    params,
    signal,
  }: {
    privateRequest: PrivateRequest;
    code: string;
    params: Dictionary;
    signal: AbortSignal;
  }) {
    return await privateRequest<PaginatedData<ContractListItem>>({
      url: `contracts/by-material/${encodeURIComponent(code)}`,
      params,
      signal,
    });
  },

  async get({ privateRequest, id, signal }: { privateRequest: PrivateRequest; id: string; signal?: AbortSignal }) {
    return await privateRequest<ContractDetailed>({ url: `contracts/${id}`, signal });
  },

  async getBoq({
    privateRequest,
    id,
    items,
    signal,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    items: ContractBoqItem[];
    signal?: AbortSignal;
  }) {
    return await privateRequest<ContractBoq>({
      url: `contracts/${id}/boq`,
      params: { items: items.map((item) => `${item.contractItemId}:${item.quantity}`).join(",") },
      signal,
    });
  },

  async validateLegacyContract({ privateRequest, dto }: { privateRequest: PrivateRequest; dto: ValidateLegacyContractDto }) {
    const { contractId, ...body } = dto;
    const url = contractId ? `contracts/legacy/${contractId}/validate-contract` : "contracts/legacy/validate-contract";
    return await privateRequest<{ ok: true }>({ method: "POST", url, data: body });
  },

  async validateLegacyItems({
    privateRequest,
    dto,
    contractId,
  }: {
    privateRequest: PrivateRequest;
    dto: ValidateLegacyContractItemsDto;
    contractId?: string;
  }) {
    const url = contractId ? `contracts/legacy/${contractId}/validate-items` : "contracts/legacy/validate-items";
    return await privateRequest<{ ok: true }>({ method: "POST", url, data: dto });
  },

  async validateLegacyUnits({
    privateRequest,
    dto,
  }: {
    privateRequest: PrivateRequest;
    dto: ValidateLegacyContractUnitsDto | ValidateUpdateLegacyContractUnitsDto;
  }) {
    const { contractId, ...body } = dto;
    const url = contractId ? `contracts/legacy/${contractId}/validate-units` : "contracts/legacy/validate-units";
    return await privateRequest<{ ok: true }>({ method: "POST", url, data: body });
  },

  async createLegacy({ privateRequest, dto }: { privateRequest: PrivateRequest; dto: CreateLegacyContractDto }) {
    return await privateRequest<CreatedLegacyContract>({ method: "POST", url: "contracts/legacy", data: dto });
  },

  async updateLegacy({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: UpdateLegacyContractDto;
  }) {
    return await privateRequest<CreatedLegacyContract>({ method: "PATCH", url: `contracts/legacy/${id}`, data: dto });
  },

  async updateLegacyItem({
    privateRequest,
    id,
    itemId,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    itemId: string;
    dto: UpdateLegacyContractLineDto;
  }) {
    return await privateRequest<CreatedLegacyContract>({
      method: "PATCH",
      url: `contracts/legacy/${id}/items/${itemId}`,
      data: dto,
    });
  },

  async cancel({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: CancelContractDto;
  }) {
    return await privateRequest<{ id: string }>({ method: "POST", url: `contracts/${id}/cancel`, data: dto });
  },
};

export default contractsApi;
