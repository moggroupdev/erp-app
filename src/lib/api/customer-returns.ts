import type { PrivateRequest, Dictionary } from "@/types/api";
import type { PaginatedData } from "@/types/global";
import type {
  CreateCustomerReturnDto,
  CustomerReturnable,
  CustomerReturnDetailed,
  CustomerReturnListItem,
  UpdateCustomerReturnDto,
} from "@/types/customer-return";

const customerReturnsApi = {
  async list({
    privateRequest,
    params,
    signal,
  }: {
    privateRequest: PrivateRequest;
    params: Dictionary;
    signal: AbortSignal;
  }) {
    return await privateRequest<PaginatedData<CustomerReturnListItem>>({
      url: "customer-returns",
      params,
      signal,
    });
  },

  async get({ privateRequest, id, signal }: { privateRequest: PrivateRequest; id: string; signal?: AbortSignal }) {
    return await privateRequest<CustomerReturnDetailed>({ url: `customer-returns/${id}`, signal });
  },

  async getReturnable({
    privateRequest,
    contractId,
    excludeReturnId,
    signal,
  }: {
    privateRequest: PrivateRequest;
    contractId: string;
    excludeReturnId?: string;
    signal?: AbortSignal;
  }) {
    return await privateRequest<CustomerReturnable>({
      url: `customer-returns/returnable/${contractId}`,
      params: excludeReturnId ? { excludeReturnId } : undefined,
      signal,
    });
  },

  async create({ privateRequest, dto }: { privateRequest: PrivateRequest; dto: CreateCustomerReturnDto }) {
    return await privateRequest<CustomerReturnDetailed>({
      url: "customer-returns",
      method: "POST",
      data: dto,
    });
  },

  async update({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: UpdateCustomerReturnDto;
  }) {
    return await privateRequest<CustomerReturnDetailed>({
      url: `customer-returns/${id}`,
      method: "PATCH",
      data: dto,
    });
  },
};

export default customerReturnsApi;
