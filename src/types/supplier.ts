import { Address } from "./address";
import { ContactPerson } from "./contact-person";
import type { SupplierClassification } from "@/lib/constants/enums/supplier-classifications";

export type Supplier = {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  taxNumber: string | null;
  commercialRegistrationNumber: string | null;
  classification: SupplierClassification | null;
  notes: string | null;
  blacklistedAt: Date | null;
  addedToBlacklistBy: string | null;
  createdAt: Date;
  createdBy: string;
};

export type SupplierWithCreator = Supplier & {
  createdBy: { id: string; name: string };
  addedToBlacklistBy: { id: string; name: string } | null;
};

export type SupplierAddress = Address & { supplierId: string };

export type SupplierContactPerson = ContactPerson & { supplierId: string };

export type SupplierAdvancePaymentCertificate = {
  id: string;
  supplierId: string;
  validFrom: string;
  validTo: string;
  requestNumber: string | null;
  officeReferenceNumber: string | null;
  issuedNumber: string | null;
  noticeDate: string | null;
  notes: string | null;
  filename: string | null;
  originalFilename: string | null;
  createdAt: string;
  createdBy: string;
};

// ==================== DTOs ====================


export type CreateSupplierDto = {
  name: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  taxNumber: string | null;
  commercialRegistrationNumber: string | null;
  classification: SupplierClassification | null;
  notes: string | null;
};

export type UpdateSupplierDto = Partial<CreateSupplierDto>;

export type CreateSupplierAddressDto = {
  countryId: string;
  cityId: string | null; // Required if the country is Egypt
  addressLine: string | null;
  isDefault: boolean;
};

export type CreateSupplierContactPersonDto = {
  name: string;
  jobTitle: string | null;
  phone: string | null;
  email: string | null;
  isPrimary: boolean;
};

export type CreateSupplierAdvancePaymentCertificateDto = {
  validFrom: string;
  validTo: string;
  requestNumber: string | null;
  officeReferenceNumber: string | null;
  issuedNumber: string | null;
  noticeDate: string | null;
  notes: string | null;
};

export type UpdateSupplierAdvancePaymentCertificateDto = Partial<CreateSupplierAdvancePaymentCertificateDto>;
