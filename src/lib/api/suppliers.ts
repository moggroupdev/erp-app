import type { PrivateRequest, Dictionary } from "@/types/api";
import type { PaginatedData } from "@/types/global";
import type {
  Supplier,
  SupplierWithCreator,
  SupplierAddress,
  SupplierContactPerson,
  SupplierAdvancePaymentCertificate,
  CreateSupplierDto,
  UpdateSupplierDto,
  CreateSupplierAddressDto,
  CreateSupplierContactPersonDto,
  CreateSupplierAdvancePaymentCertificateDto,
  UpdateSupplierAdvancePaymentCertificateDto,
} from "@/types/supplier";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";

export type SuppliersPrintFilters = {
  keyword?: string;
  classification?: string | null;
  blacklisted?: boolean;
};

const suppliersApi = {
  async create({ privateRequest, dto }: { privateRequest: PrivateRequest; dto: CreateSupplierDto }) {
    return await privateRequest<Supplier>({ method: "POST", url: "suppliers", data: dto });
  },

  async list({
    privateRequest,
    params,
    signal,
  }: {
    privateRequest: PrivateRequest;
    params: Dictionary;
    signal: AbortSignal;
  }) {
    return await privateRequest<PaginatedData<Supplier>>({ url: "suppliers", params, signal });
  },

  async listAllToPrint({
    privateRequest,
    signal,
    filters = {},
  }: {
    privateRequest: PrivateRequest;
    signal?: AbortSignal;
    filters?: SuppliersPrintFilters;
  }) {
    const result = await privateRequest<PaginatedData<Supplier>>({
      url: "suppliers",
      params: {
        limit: Infinity,
        sort: "name",
        ...removeEmptyParams({
          keyword: filters.keyword,
          classification: filters.classification,
          blacklisted: filters.blacklisted ? "true" : "",
        }),
      },
      signal,
    });

    return result.data;
  },

  async get({ privateRequest, id, signal }: { privateRequest: PrivateRequest; id: string; signal?: AbortSignal }) {
    return await privateRequest<SupplierWithCreator>({ url: `suppliers/${id}`, signal });
  },

  async update({ privateRequest, id, dto }: { privateRequest: PrivateRequest; id: string; dto: UpdateSupplierDto }) {
    return await privateRequest<Supplier>({ method: "PUT", url: `suppliers/${id}`, data: dto });
  },

  async addToBlacklist({ privateRequest, id }: { privateRequest: PrivateRequest; id: string }) {
    return await privateRequest<Supplier>({ method: "PUT", url: `suppliers/${id}/blacklist` });
  },

  async removeFromBlacklist({ privateRequest, id }: { privateRequest: PrivateRequest; id: string }) {
    return await privateRequest<Supplier>({ method: "DELETE", url: `suppliers/${id}/blacklist` });
  },

  // ========================= Addresses =========================

  async addAddress({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: CreateSupplierAddressDto;
  }) {
    return await privateRequest<SupplierAddress>({ method: "POST", url: `suppliers/${id}/addresses`, data: dto });
  },

  async listAddresses({ privateRequest, id, signal }: { privateRequest: PrivateRequest; id: string; signal?: AbortSignal }) {
    return await privateRequest<SupplierAddress[]>({ url: `suppliers/${id}/addresses`, signal });
  },

  async setDefaultAddress({
    privateRequest,
    id,
    addressId,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    addressId: string;
  }) {
    return await privateRequest<SupplierAddress>({
      method: "PUT",
      url: `suppliers/${id}/addresses/${addressId}/default`,
    });
  },

  // ========================= Contact persons =========================

  async addContactPerson({
    privateRequest,
    id,
    dto,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: CreateSupplierContactPersonDto;
  }) {
    return await privateRequest<SupplierContactPerson>({
      method: "POST",
      url: `suppliers/${id}/contact-persons`,
      data: dto,
    });
  },

  async listContactPersons({
    privateRequest,
    id,
    signal,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    signal?: AbortSignal;
  }) {
    return await privateRequest<SupplierContactPerson[]>({ url: `suppliers/${id}/contact-persons`, signal });
  },

  async setPrimaryContactPerson({
    privateRequest,
    id,
    contactPersonId,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    contactPersonId: string;
  }) {
    return await privateRequest<SupplierContactPerson>({
      method: "PUT",
      url: `suppliers/${id}/contact-persons/${contactPersonId}/primary`,
    });
  },

  // ========================= Advance payment certificates =========================

  async listAdvancePaymentCertificates({
    privateRequest,
    id,
    signal,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    signal?: AbortSignal;
  }) {
    return await privateRequest<SupplierAdvancePaymentCertificate[]>({
      url: `suppliers/${id}/advance-payment-certificates`,
      signal,
    });
  },

  async addAdvancePaymentCertificate({
    privateRequest,
    id,
    dto,
    file,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    dto: CreateSupplierAdvancePaymentCertificateDto;
    file?: File | null;
  }) {
    const data = buildCertificateFormData(dto, file);
    return await privateRequest<SupplierAdvancePaymentCertificate>({
      method: "POST",
      url: `suppliers/${id}/advance-payment-certificates`,
      data,
    });
  },

  async updateAdvancePaymentCertificate({
    privateRequest,
    id,
    certificateId,
    dto,
    file,
    removeFile = false,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    certificateId: string;
    dto: UpdateSupplierAdvancePaymentCertificateDto;
    file?: File | null;
    removeFile?: boolean;
  }) {
    const data = buildCertificateFormData(dto, file, removeFile);
    return await privateRequest<SupplierAdvancePaymentCertificate>({
      method: "PATCH",
      url: `suppliers/${id}/advance-payment-certificates/${certificateId}`,
      data,
    });
  },

  async deleteAdvancePaymentCertificate({
    privateRequest,
    id,
    certificateId,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    certificateId: string;
  }) {
    return await privateRequest<SupplierAdvancePaymentCertificate>({
      method: "DELETE",
      url: `suppliers/${id}/advance-payment-certificates/${certificateId}`,
    });
  },

  async getAdvancePaymentCertificateFileBlob({
    privateRequest,
    id,
    certificateId,
    signal,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    certificateId: string;
    signal?: AbortSignal;
  }) {
    return await privateRequest<Blob>({
      url: `suppliers/${id}/advance-payment-certificates/${certificateId}/file`,
      params: { _t: Date.now() },
      blob: true,
      signal,
    });
  },

  async downloadAdvancePaymentCertificateFile({
    privateRequest,
    id,
    certificateId,
    originalFilename,
  }: {
    privateRequest: PrivateRequest;
    id: string;
    certificateId: string;
    originalFilename: string | null;
  }) {
    return await privateRequest<null>({
      url: `suppliers/${id}/advance-payment-certificates/${certificateId}/file`,
      params: { _t: Date.now() },
      download: true,
      filename: originalFilename || "certificate",
    });
  },
};

function buildCertificateFormData(
  dto: CreateSupplierAdvancePaymentCertificateDto | UpdateSupplierAdvancePaymentCertificateDto,
  file?: File | null,
  removeFile = false,
) {
  const data = new FormData();
  if (dto.validFrom != null) data.append("validFrom", dto.validFrom);
  if (dto.validTo != null) data.append("validTo", dto.validTo);
  if ("requestNumber" in dto) data.append("requestNumber", dto.requestNumber ?? "");
  if ("officeReferenceNumber" in dto) data.append("officeReferenceNumber", dto.officeReferenceNumber ?? "");
  if ("issuedNumber" in dto) data.append("issuedNumber", dto.issuedNumber ?? "");
  if ("noticeDate" in dto) data.append("noticeDate", dto.noticeDate ?? "");
  if ("notes" in dto) data.append("notes", dto.notes ?? "");
  if (file) data.append("file", file);
  else if (removeFile) data.append("removeFile", "true");
  return data;
}

export default suppliersApi;
