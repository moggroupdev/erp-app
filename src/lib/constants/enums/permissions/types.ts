import type { AssignablePermission } from "./values";

export type LocalizedLabel = { en: string; ar: string };

export type PermissionDomain =
  | "organization"
  | "sales"
  | "products"
  | "production"
  | "warehouse"
  | "procurement"
  | "reports"
  | "dashboard";

export type PermissionResourceDefinition = {
  key: string;
  label: LocalizedLabel;
  /** Insertion order is the display order in the role form. */
  permissions: Partial<Record<AssignablePermission, LocalizedLabel>>;
};

export type PermissionDomainDefinition = {
  domain: PermissionDomain;
  label: LocalizedLabel;
  resources: PermissionResourceDefinition[];
};

export type PermissionDomainGroupResource = {
  key: string;
  label: LocalizedLabel;
  permissions: AssignablePermission[];
};

export type PermissionDomainGroup = {
  domain: PermissionDomain;
  label: LocalizedLabel;
  /** Flat list in catalog order (backward-compatible for consumers). */
  permissions: AssignablePermission[];
  /** Resource sub-sections for the role form and details. */
  resources: PermissionDomainGroupResource[];
};
