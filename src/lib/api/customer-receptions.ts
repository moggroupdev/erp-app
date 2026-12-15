import type { PrivateRequest, Dictionary } from "@/types/api";
import type { PaginatedData } from "@/types/global";
import type {
  CreateCustomerReceptionDto,
  CustomerReceptionDetailed,
  CustomerReceptionListItem,
  UpdateCustomerReceptionDto,
} from "@/types/customer-reception";

const customerReceptionsApi = {
  async list({
    privateRequest,
    params,
    signal,
  }: {
    privateRequest: PrivateRequest;
    params: Dictionary;
    signal: AbortSignal;
  }) {
    return await privateRequest<PaginatedData<CustomerReceptionListItem>>({
      url: "customer-receptions",
      params,
      signal,
    });
  },

  async get({ privateRequest, id, signal }: { privateRequest: PrivateRequest; id: string; signal?: AbortSignal }) {
    return await privateRequest<CustomerReceptionDetailed>({ url: `customer-receptions/${id}`, signal });
  },

  async getNextLegacyNumber({ privateRequest, signal }: { privateRequest: PrivateRequest; signal?: AbortSignal }) {
    return await privateRequest<{ nextLegacyNumber: number }>({
      url: "customer-receptions/next-legacy-number",
      signal,
    });
  },

  async create({
    privateRequest,
    dto,
  }: {
    privateRequest: PrivateRequest;
    dto: CreateCustomerReceptionDto;
  }) {
    return await privateRequest<CustomerReceptionDetailed>({
      url: "customer-receptions",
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
    dto: UpdateCustomerReceptionDto;
  }) {
    return await privateRequest<CustomerReceptionDetailed>({
      url: `customer-receptions/${id}`,
      method: "PATCH",
      data: dto,
    });
  },
};

export default customerReceptionsApi;
