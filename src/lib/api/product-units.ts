import type { Dictionary, PrivateRequest } from "@/types/api";
import type { PaginatedData } from "@/types/global";
import type { ProductUnitDetailed, ProductUnitListItem } from "@/types/product-unit";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";

export type ProductUnitsPrintFilters = {
  keyword?: string;
  productCode?: string | null;
  customerId?: string | null;
  contractId?: string | null;
  state?: string | null;
  warrantyStatus?: string | null;
  customerReceivedFrom?: string | null;
  customerReceivedTo?: string | null;
  warrantyStartedFrom?: string | null;
  warrantyStartedTo?: string | null;
};

/** `YYYY-MM-DD` from a date picker to a local start/end-of-day ISO instant. */
function toDayBoundary(date: string | null | undefined, boundary: "start" | "end") {
  if (!date) return "";
  const parsed = new Date(`${date.slice(0, 10)}T${boundary === "start" ? "00:00:00.000" : "23:59:59.999"}`);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

/** Maps UI filter names to the server query params (range ends use the `[gte]` / `[lte]` operators). */
export function buildProductUnitsFilterParams(filters: ProductUnitsPrintFilters) {
  return removeEmptyParams({
    keyword: filters.keyword,
    productCode: filters.productCode,
    customerId: filters.customerId,
    contractId: filters.contractId,
    state: filters.state,
    warrantyStatus: filters.warrantyStatus,
    "customerReceivedAt[gte]": toDayBoundary(filters.customerReceivedFrom, "start"),
    "customerReceivedAt[lte]": toDayBoundary(filters.customerReceivedTo, "end"),
    "warrantyStartedAt[gte]": toDayBoundary(filters.warrantyStartedFrom, "start"),
    "warrantyStartedAt[lte]": toDayBoundary(filters.warrantyStartedTo, "end"),
  });
}

const productUnitsApi = {
  async list({
    privateRequest,
    params,
    signal,
  }: {
    privateRequest: PrivateRequest;
    params: Dictionary;
    signal: AbortSignal;
  }) {
    return await privateRequest<PaginatedData<ProductUnitListItem>>({ url: "product-units", params, signal });
  },

  async listAllToPrint({
    privateRequest,
    signal,
    filters = {},
  }: {
    privateRequest: PrivateRequest;
    signal?: AbortSignal;
    filters?: ProductUnitsPrintFilters;
  }) {
    const result = await privateRequest<PaginatedData<ProductUnitListItem>>({
      url: "product-units",
      params: {
        limit: Infinity,
        sortBy: "serialNumber",
        ...buildProductUnitsFilterParams(filters),
      },
      signal,
    });

    return result.data;
  },

  async get({ privateRequest, id, signal }: { privateRequest: PrivateRequest; id: string; signal?: AbortSignal }) {
    return await privateRequest<ProductUnitDetailed>({ url: `product-units/${id}`, signal });
  },
};

export default productUnitsApi;
