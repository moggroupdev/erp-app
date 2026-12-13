import type { PrivateRequest, Dictionary } from "@/types/api";
import type { PaginatedData } from "@/types/global";
import type { CustomerReceptionDetailed, CustomerReceptionListItem } from "@/types/customer-reception";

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
};

export default customerReceptionsApi;
