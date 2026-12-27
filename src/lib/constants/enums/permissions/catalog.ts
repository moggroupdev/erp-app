import type { AssignablePermission } from "./values";
import type { PermissionDomainDefinition } from "./types";
import { ORGANIZATION_DOMAIN } from "./catalog/organization";
import { SALES_DOMAIN } from "./catalog/sales";
import { PRODUCTS_DOMAIN } from "./catalog/products";
import { PRODUCTION_DOMAIN } from "./catalog/production";
import { WAREHOUSE_DOMAIN } from "./catalog/warehouse";
import { PROCUREMENT_DOMAIN } from "./catalog/procurement";
import { REPORTS_DOMAIN } from "./catalog/reports";
import { DASHBOARD_DOMAIN } from "./catalog/dashboard";

/**
 * Single source for permission labels and role-form grouping.
 * Domain and resource order follow the sidebar. Action order inside each
 * resource: View → Look up → Add → Update → Delete → specials → Print / Download.
 */
export const PERMISSION_CATALOG = [
  ORGANIZATION_DOMAIN,
  SALES_DOMAIN,
  PRODUCTS_DOMAIN,
  PRODUCTION_DOMAIN,
  WAREHOUSE_DOMAIN,
  PROCUREMENT_DOMAIN,
  REPORTS_DOMAIN,
  DASHBOARD_DOMAIN,
] as const satisfies readonly PermissionDomainDefinition[];

/** Distributes over the resource union so keys become a union, not an intersection. */
type CatalogPermission = (typeof PERMISSION_CATALOG)[number]["resources"][number] extends infer Resource
  ? Resource extends { permissions: infer Permissions }
    ? keyof Permissions
    : never
  : never;

/** Every assignable permission must appear in the catalog. */
type AssertAllAssignableInCatalog = Exclude<AssignablePermission, CatalogPermission> extends never
  ? true
  : ["Missing from catalog:", Exclude<AssignablePermission, CatalogPermission>];

/** Catalog may only contain assignable (server) permissions. */
type AssertCatalogOnlyAssignable = Exclude<CatalogPermission, AssignablePermission> extends never
  ? true
  : ["Not in PERMISSION_VALUES:", Exclude<CatalogPermission, AssignablePermission>];

const _assertAllAssignableInCatalog: AssertAllAssignableInCatalog = true;
const _assertCatalogOnlyAssignable: AssertCatalogOnlyAssignable = true;
void _assertAllAssignableInCatalog;
void _assertCatalogOnlyAssignable;

/** Runtime uniqueness: a permission must belong to exactly one resource. */
function assertUniqueCatalogPermissions() {
  const seen = new Map<string, string>();
  for (const domain of PERMISSION_CATALOG) {
    for (const resource of domain.resources) {
      const path = `${domain.domain}/${resource.key}`;
      for (const permission of Object.keys(resource.permissions)) {
        const previous = seen.get(permission);
        if (previous) {
          throw new Error(
            `Permission "${permission}" appears in both "${previous}" and "${path}". Each permission must belong to exactly one resource.`,
          );
        }
        seen.set(permission, path);
      }
    }
  }
}

assertUniqueCatalogPermissions();
