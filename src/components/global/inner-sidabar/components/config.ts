import type { LucideIcon } from "lucide-react";
import { UserState } from "@/types/user";
import {
  PERMISSIONS,
  MATERIAL_REPORT_PERMISSIONS,
  MATERIAL_PURCHASING_REPORT_PERMISSIONS,
  ACCOUNTING_REPORT_PERMISSIONS,
  PRODUCTION_REPORT_PERMISSIONS,
  SALES_REPORT_PERMISSIONS,
  type Permission,
} from "@/lib/constants/enums/permissions";
import {
  BadgeDollarSign,
  Boxes,
  Building2,
  ChartNoAxesCombined,
  ClipboardList,
  Factory,
  FileSearch,
  FileText,
  HandCoins,
  Hammer,
  Handshake,
  History,
  Home,
  Landmark,
  LayoutGrid,
  PackagePlus,
  PackageSearch,
  ReceiptText,
  Undo2,
  Refrigerator,
  Ruler,
  ScrollText,
  Shield,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";

/**
 * Sidebar gates planned modules with `NAV_PLACEHOLDER_PERMISSION_VALUES` from
 * `@/lib/constants/enums/permissions` until those permissions exist on erp-server.
 */

// =============== TYPES ===============

export type SidebarLeafConfig = {
  label: { en: string; ar: string };
  href: string;
  icon: LucideIcon;
  requiredPermission?: Permission | readonly Permission[];
};

export type SidebarGroupConfig = {
  label: { en: string; ar: string };
  href?: string;
  icon: LucideIcon;
  requiredPermission?: Permission | readonly Permission[];
  items: SidebarLeafConfig[];
};

export type SidebarEntryConfig = SidebarLeafConfig | SidebarGroupConfig;

// =============== CONFIG ===============

export const sidebarConfig: SidebarEntryConfig[] = [
  {
    label: { en: "Dashboard", ar: "الرئيسية" },
    href: "/dashboard",
    icon: Home,
    requiredPermission: PERMISSIONS.SHOW_ANALYTICS,
    items: [],
  },
  {
    label: { en: "Reports", ar: "التقارير" },
    href: "/reports",
    icon: ChartNoAxesCombined,
    items: [
      {
        label: { en: "Sales", ar: "المبيعات" },
        href: "/reports/sales",
        icon: BadgeDollarSign,
        requiredPermission: SALES_REPORT_PERMISSIONS,
      },
      {
        label: { en: "Inventory", ar: "المخزون" },
        href: "/reports/materials",
        icon: Boxes,
        requiredPermission: MATERIAL_REPORT_PERMISSIONS,
      },
      {
        label: { en: "Purchases", ar: "المشتريات" },
        href: "/reports/purchasing-materials",
        icon: ShoppingCart,
        requiredPermission: MATERIAL_PURCHASING_REPORT_PERMISSIONS,
      },
      {
        label: { en: "Accounting", ar: "الحسابات" },
        href: "/reports/accounting",
        icon: Landmark,
        requiredPermission: ACCOUNTING_REPORT_PERMISSIONS,
      },
      {
        label: { en: "Production", ar: "الإنتاج" },
        href: "/reports/production",
        icon: Factory,
        requiredPermission: PRODUCTION_REPORT_PERMISSIONS,
      },
    ],
  },
  {
    label: { en: "Sales & Customers", ar: "المبيعات والعملاء" },
    icon: BadgeDollarSign,
    items: [
      {
        label: { en: "Customers", ar: "العملاء" },
        href: "/sales/customers",
        icon: Users,
        requiredPermission: PERMISSIONS.READ_CUSTOMERS,
      },
      {
        label: { en: "Inquiries", ar: "الاستفسارات" },
        href: "/sales/inquiries",
        icon: FileSearch,
        requiredPermission: PERMISSIONS.READ_INQUIRIES,
      },
      {
        label: { en: "Previews (Site Visits)", ar: "المعاينات (الزيارات الميدانية)" },
        href: "/sales/previews",
        icon: ClipboardList,
        requiredPermission: PERMISSIONS.READ_PREVIEWS,
      },
      {
        label: { en: "Offers / Quotations", ar: "عروض الأسعار" },
        href: "/sales/offers",
        icon: FileText,
        requiredPermission: PERMISSIONS.READ_OFFERS,
      },
      {
        label: { en: "Contract Reviews", ar: "مراجعات العقود" },
        href: "/sales/contracts",
        icon: FileText,
        requiredPermission: PERMISSIONS.READ_CONTRACTS,
      },
      {
        label: { en: "Complaints", ar: "الشكاوي" },
        href: "/sales/complaints",
        icon: FileSearch,
        requiredPermission: PERMISSIONS.READ_COMPLAINTS,
      },
    ],
  },
  {
    label: { en: "Product Catalog", ar: "كتالوج المنتجات" },
    icon: PackageSearch,
    items: [
      {
        label: { en: "Products Catalog", ar: "الكتالوج" },
        href: "/products",
        icon: LayoutGrid,
        requiredPermission: PERMISSIONS.READ_PRODUCTS,
      },
      {
        label: { en: "Product Units", ar: "المعدّات" },
        href: "/products/units",
        icon: Refrigerator,
        requiredPermission: PERMISSIONS.READ_PRODUCT_UNITS,
      },
    ],
  },
  {
    label: { en: "Production Plans", ar: "خطط الإنتاج" },
    href: "/production/plans",
    icon: Factory,
    requiredPermission: PERMISSIONS.READ_PRODUCTION_PLANS,
    items: [],
  },
  {
    label: { en: "Warehouse", ar: "المخازن" },
    icon: Boxes,
    items: [
      {
        label: { en: "Materials List", ar: "قائمة المواد" },
        href: "/warehouse/materials",
        icon: PackageSearch,
        requiredPermission: PERMISSIONS.READ_MATERIALS,
      },
      {
        label: { en: "Unit Calculator", ar: "حاسبة الوحدات" },
        href: "/warehouse/unit-conversion-tool",
        icon: Ruler,
        requiredPermission: PERMISSIONS.USE_UNIT_CONVERSION_TOOL,
      },
      {
        label: { en: "Inventory Transactions", ar: "حركات المخزون" },
        href: "/warehouse/transactions",
        icon: ReceiptText,
        requiredPermission: PERMISSIONS.READ_INVENTORY_TRANSACTIONS,
      },
      {
        label: { en: "Legacy Issue Permits", ar: "أذونات الصرف المرحلية" },
        href: "/warehouse/legacy-issue-permits",
        icon: History,
        requiredPermission: PERMISSIONS.READ_LEGACY_ISSUE_PERMITS,
      },
      {
        label: { en: "Legacy Receipt Permits", ar: "أذونات الإضافة المرحلية" },
        href: "/warehouse/legacy-receipt-permits",
        icon: PackagePlus,
        requiredPermission: PERMISSIONS.ADD_LEGACY_RECEIPT_PERMIT,
      },
    ],
  },
  {
    label: { en: "Procurement", ar: "المشتريات" },
    icon: ShoppingCart,
    items: [
      {
        label: { en: "Suppliers", ar: "الموردون" },
        href: "/procurement/suppliers",
        icon: HandCoins,
        requiredPermission: PERMISSIONS.READ_SUPPLIERS,
      },
      {
        label: { en: "Material Purchase Requisitions", ar: "طلبات شراء الخامات" },
        href: "/procurement/material-requisitions",
        icon: ClipboardList,
        requiredPermission: PERMISSIONS.READ_MATERIAL_PURCHASE_REQUISITIONS,
      },
      {
        label: { en: "Requests for Quotation", ar: "طلبات عروض الأسعار" },
        href: "/procurement/requests-for-quotation",
        icon: FileSearch,
        requiredPermission: PERMISSIONS.READ_REQUEST_FOR_QUOTATIONS,
      },
      {
        label: { en: "Material Purchase Orders", ar: "أوامر توريد الخامات" },
        href: "/procurement/material-orders",
        icon: FileText,
        requiredPermission: PERMISSIONS.READ_MATERIAL_PURCHASE_ORDERS,
      },
      {
        label: { en: "Supplier Invoices", ar: "فواتير الموردين" },
        href: "/procurement/supplier-invoices",
        icon: ReceiptText,
        requiredPermission: PERMISSIONS.READ_SUPPLIER_INVOICES,
      },
    ],
  },
  {
    label: { en: "Delivery & Installation", ar: "التسليم والتركيب" },
    icon: Truck,
    items: [
      {
        label: { en: "Trips", ar: "المأموريات" },
        href: "/fulfillment/trips",
        icon: ScrollText,
        requiredPermission: PERMISSIONS.READ_TRIPS,
      },
      {
        label: { en: "Reception vouchers", ar: "سندات الاستلام" },
        href: "/fulfillment/receptions",
        icon: Handshake,
        requiredPermission: PERMISSIONS.READ_CUSTOMER_RECEPTIONS,
      },
      {
        label: { en: "Return vouchers", ar: "سندات الارتجاع" },
        href: "/fulfillment/returns",
        icon: Undo2,
        requiredPermission: PERMISSIONS.READ_CUSTOMER_RETURNS,
      },
      {
        label: { en: "Deliveries", ar: "النقل والتشوين" },
        href: "/fulfillment/deliveries",
        icon: Truck,
        requiredPermission: PERMISSIONS.READ_DELIVERIES,
      },
      {
        label: { en: "Installations", ar: "التركيبات" },
        href: "/fulfillment/installations",
        icon: Hammer,
        requiredPermission: PERMISSIONS.READ_INSTALLATIONS,
      },
    ],
  },
  {
    label: { en: "Maintenance & Service", ar: "الصيانة والخدمة" },
    icon: Wrench,
    items: [
      {
        label: { en: "Service Agreements", ar: "عقود الصيانة" },
        href: "/maintenance/agreements",
        icon: FileText,
        requiredPermission: PERMISSIONS.READ_SERVICE_AGREEMENTS,
      },
      {
        label: { en: "Maintenance Orders", ar: "أوامر الصيانة" },
        href: "/maintenance/orders",
        icon: Wrench,
        requiredPermission: PERMISSIONS.READ_MAINTENANCE_ORDERS,
      },
    ],
  },
  {
    label: { en: "Organization", ar: "المؤسسة" },
    icon: Building2,
    items: [
      {
        label: { en: "Users", ar: "المستخدمون" },
        href: "/organization/users",
        icon: UserCog,
        requiredPermission: PERMISSIONS.READ_USERS,
      },
      {
        label: { en: "Roles", ar: "الأدوار" },
        href: "/organization/roles",
        icon: Shield,
        requiredPermission: PERMISSIONS.READ_ROLES,
      },
      {
        label: { en: "Departments", ar: "الأقسام" },
        href: "/organization/departments",
        icon: Building2,
        requiredPermission: PERMISSIONS.READ_DEPARTMENTS,
      },
      {
        label: { en: "Audit Logs", ar: "السجلات" },
        href: "/organization/audit-logs",
        icon: History,
        requiredPermission: PERMISSIONS.READ_AUDIT_LOGS,
      },
    ],
  },
];

// =============== HELPERS ===============

export function isSidebarGroup(entry: SidebarEntryConfig): entry is SidebarGroupConfig {
  return "items" in entry;
}

export function getSidebarEntryKey(entry: SidebarEntryConfig): string {
  if (isSidebarGroup(entry)) return entry.href ?? entry.label.en;
  return entry.href;
}

export function canAccessEntry(entry: SidebarEntryConfig, user: UserState): boolean {
  if (!user) return false;
  if (user.isAdmin) return true;

  // Nested groups are visible if any child is. Empty `items` is a top-level link.
  if (isSidebarGroup(entry) && entry.items.length > 0) {
    return entry.items.some((item) => canAccessEntry(item, user));
  }

  if (entry.requiredPermission) {
    const required = Array.isArray(entry.requiredPermission) ? entry.requiredPermission : [entry.requiredPermission];
    return required.some((p) => user.role.permissions.includes(p));
  }
  return true;
}

export function isPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
