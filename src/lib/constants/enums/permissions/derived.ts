import type { LocalizedEntity } from "@/lib/i18n/types";
import { PERMISSION_CATALOG } from "./catalog";
import type { LocalizedLabel, PermissionDomainGroup } from "./types";
import { PERMISSIONS, type AssignablePermission, type NavPlaceholderPermission, type Permission } from "./values";

const NAV_PLACEHOLDER_LABELS: Record<NavPlaceholderPermission, LocalizedLabel> = {
  read_inquiries: { en: "View inquiries", ar: "عرض الاستفسارات" },
  read_previews: { en: "View previews", ar: "عرض المعاينات" },
  read_offers: { en: "View offers", ar: "عرض العروض" },
  read_complaints: { en: "View complaints", ar: "عرض الشكاوي" },
  read_production_plans: { en: "View production plans", ar: "عرض خطط الإنتاج" },
  read_trips: { en: "View trips", ar: "عرض الرحلات" },
  read_deliveries: { en: "View deliveries", ar: "عرض التسليمات" },
  read_installations: { en: "View installations", ar: "عرض التركيبات" },
  read_service_agreements: { en: "View service agreements", ar: "عرض اتفاقيات الخدمة" },
  read_maintenance_orders: { en: "View maintenance orders", ar: "عرض أوامر الصيانة" },
};

function buildPermissionLabels(): LocalizedEntity<Permission> {
  const labels = {} as LocalizedEntity<Permission>;

  for (const domain of PERMISSION_CATALOG) {
    for (const resource of domain.resources) {
      for (const [permission, label] of Object.entries(resource.permissions) as [AssignablePermission, LocalizedLabel][]) {
        labels[permission] = { value: permission, label };
      }
    }
  }

  for (const [permission, label] of Object.entries(NAV_PLACEHOLDER_LABELS) as [NavPlaceholderPermission, LocalizedLabel][]) {
    labels[permission] = { value: permission, label };
  }

  return labels;
}

function buildDomainGroups(): PermissionDomainGroup[] {
  return PERMISSION_CATALOG.map((domain) => {
    const resources = domain.resources.map((resource) => {
      const permissions = Object.keys(resource.permissions) as AssignablePermission[];
      return {
        key: resource.key,
        label: { ...resource.label },
        permissions,
      };
    });

    return {
      domain: domain.domain,
      label: { ...domain.label },
      permissions: resources.flatMap((resource) => resource.permissions),
      resources,
    };
  });
}

function resourcePermissionSet(domainKey: string, resourceKey: string): Set<string> {
  const domain = PERMISSION_CATALOG.find((entry) => entry.domain === domainKey);
  const resource = domain?.resources.find((entry) => entry.key === resourceKey);
  if (!resource) {
    throw new Error(`Permission catalog resource not found: ${domainKey}/${resourceKey}`);
  }
  return new Set(Object.keys(resource.permissions));
}

function assertHubMatchesCatalog(
  hubName: string,
  domainKey: string,
  resourceKey: string,
  hubPermissions: readonly string[],
  exclude: readonly string[] = [],
) {
  const catalogKeys = resourcePermissionSet(domainKey, resourceKey);
  for (const key of exclude) catalogKeys.delete(key);

  const hubSet = new Set(hubPermissions);
  for (const key of catalogKeys) {
    if (!hubSet.has(key)) {
      throw new Error(`${hubName} is missing catalog permission "${key}" from ${domainKey}/${resourceKey}.`);
    }
  }
  for (const key of hubSet) {
    if (!catalogKeys.has(key)) {
      throw new Error(`${hubName} has "${key}" which is not in catalog ${domainKey}/${resourceKey} (after excludes).`);
    }
  }
}

export const PERMISSION_LABELS: LocalizedEntity<Permission> = buildPermissionLabels();

export const PERMISSION_LABELS_LIST = Object.values(PERMISSION_LABELS);

/** Permission groups aligned with sidebar domains. */
export const PERMISSION_DOMAIN_GROUPS: PermissionDomainGroup[] = buildDomainGroups();

/** Inventory report permissions — hub/sidebar visible if user has any. */
export const MATERIAL_REPORT_PERMISSIONS = [
  PERMISSIONS.READ_MATERIAL_INVENTORY_SUMMARY_REPORT,
  PERMISSIONS.READ_MATERIAL_CATEGORY_STATS_REPORT,
  PERMISSIONS.READ_LEGACY_ISSUE_PERMIT_SUMMARY_REPORT,
  PERMISSIONS.READ_MATERIAL_LEGACY_ISSUE_PERMIT_HISTORY_REPORT,
  PERMISSIONS.READ_MATERIAL_CURRENT_QUANTITIES_REPORT,
  PERMISSIONS.READ_MATERIAL_STOCK_CARD_REPORT,
  PERMISSIONS.READ_MATERIAL_CURRENT_QUANTITIES_LEGACY_REPORT,
  PERMISSIONS.READ_MATERIAL_STOCK_CARD_LEGACY_REPORT,
] as const;

/**
 * Purchasing report permissions — hub/sidebar visible if user has any.
 * Excludes `download_material_purchasing_requisition_follow_up_report` so that
 * permission alone does not unlock the purchases hub.
 */
export const MATERIAL_PURCHASING_REPORT_PERMISSIONS = [
  PERMISSIONS.READ_MATERIAL_PURCHASING_SPENDING_SUMMARY_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_PRICE_HISTORY_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_CATEGORY_STATS_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_SUBCATEGORY_STATS_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_SUPPLIER_STATS_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_SUPPLIER_COMPARISON_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_TOTAL_AMOUNT_MISMATCHES_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_PRICE_OUTLIERS_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_AVERAGE_PRICE_GAPS_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_REQUISITION_FOLLOW_UP_REPORT,
  PERMISSIONS.READ_MATERIAL_PURCHASING_REQUISITION_HISTORY_REPORT,
] as const;

/** Accounting report permissions — hub/sidebar visible if user has any. */
export const ACCOUNTING_REPORT_PERMISSIONS = [PERMISSIONS.READ_ACCOUNTING_SUPPLIER_INVOICES_REPORT] as const;

/** Production report permissions — hub/sidebar visible if user has any. */
export const PRODUCTION_REPORT_PERMISSIONS = [PERMISSIONS.READ_PRODUCT_BOM_FOLLOW_UP_REPORT] as const;

/** Sales report permissions — hub/sidebar visible if user has any. */
export const SALES_REPORT_PERMISSIONS = [
  PERMISSIONS.READ_SALES_CONTRACTS_SUMMARY_REPORT,
  PERMISSIONS.READ_SALES_ITEM_SALES_REPORT,
  PERMISSIONS.READ_SALES_PRODUCT_HISTORY_REPORT,
  PERMISSIONS.READ_SALES_CUSTOMER_REPORT,
  PERMISSIONS.READ_SALES_CONTRACT_RECEPTION_REPORT,
] as const;

assertHubMatchesCatalog("MATERIAL_REPORT_PERMISSIONS", "reports", "inventory", MATERIAL_REPORT_PERMISSIONS);
assertHubMatchesCatalog(
  "MATERIAL_PURCHASING_REPORT_PERMISSIONS",
  "reports",
  "purchases",
  MATERIAL_PURCHASING_REPORT_PERMISSIONS,
  [PERMISSIONS.DOWNLOAD_MATERIAL_PURCHASING_REQUISITION_FOLLOW_UP_REPORT],
);
assertHubMatchesCatalog("ACCOUNTING_REPORT_PERMISSIONS", "reports", "accounting", ACCOUNTING_REPORT_PERMISSIONS);
assertHubMatchesCatalog("PRODUCTION_REPORT_PERMISSIONS", "reports", "production", PRODUCTION_REPORT_PERMISSIONS);
assertHubMatchesCatalog("SALES_REPORT_PERMISSIONS", "reports", "sales", SALES_REPORT_PERMISSIONS);

/** All report permissions — /reports index visible if user has any. */
export const ALL_REPORT_PERMISSIONS = [
  ...MATERIAL_REPORT_PERMISSIONS,
  ...MATERIAL_PURCHASING_REPORT_PERMISSIONS,
  ...ACCOUNTING_REPORT_PERMISSIONS,
  ...PRODUCTION_REPORT_PERMISSIONS,
  ...SALES_REPORT_PERMISSIONS,
] as const;
