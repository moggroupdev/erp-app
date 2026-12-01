import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

/**
 * Keep aligned with erp-server `src/utils/constants.ts` → `PERMISSION_VALUES`.
 * Do not invent values here; planned sidebar-only gates go in `NAV_PLACEHOLDER_PERMISSION_VALUES`.
 */
export const PERMISSION_VALUES = [
  "add_user",
  "read_users",
  "lookup_users",
  "print_users_list",
  "update_user",
  "delete_user",
  "add_role",
  "read_roles",
  "update_role",
  "delete_role",
  "add_department",
  "read_departments",
  "update_department",
  "read_production_department_managers",
  "update_production_department_managers",
  "add_supplier",
  "read_suppliers",
  "update_supplier",
  "print_suppliers_list",
  "print_supplier_quotation_request",
  "add_supplier_advance_payment_certificate",
  "read_supplier_advance_payment_certificates",
  "update_supplier_advance_payment_certificate",
  "delete_supplier_advance_payment_certificate",
  "add_customer",
  "read_customers",
  "update_customer",
  "merge_customers",
  "print_customers_list",
  "read_contracts",
  "add_legacy_contract",
  "update_legacy_contract",
  "add_material",
  "read_materials",
  "update_material",
  "delete_material",
  "read_deleted_materials",
  "restore_material",
  "merge_materials",
  "set_material_market_price",
  "set_material_type",
  "print_materials_list",
  "add_material_category",
  "update_material_category",
  "add_material_unit_conversion",
  "update_material_unit_conversion",
  "use_unit_conversion_tool",
  "add_manufactured_material_bom",
  "read_manufactured_material_boms",
  "update_manufactured_material_bom",
  "delete_manufactured_material_bom",
  "read_material_inventory_summary_report",
  "read_material_category_stats_report",
  "read_legacy_issue_permit_summary_report",
  "read_material_legacy_issue_permit_history_report",
  "read_material_purchasing_spending_summary_report",
  "read_material_purchasing_price_history_report",
  "read_material_purchasing_category_stats_report",
  "read_material_purchasing_subcategory_stats_report",
  "read_material_purchasing_supplier_stats_report",
  "read_material_purchasing_supplier_comparison_report",
  "read_material_purchasing_total_amount_mismatches_report",
  "read_material_purchasing_price_outliers_report",
  "read_material_purchasing_average_price_gaps_report",
  "read_material_purchasing_requisition_follow_up_report",
  "download_material_purchasing_requisition_follow_up_report",
  "read_material_purchasing_requisition_history_report",
  "read_accounting_supplier_invoices_report",
  "read_product_bom_follow_up_report",
  "add_product",
  "read_products",
  "update_product",
  "print_products_list",
  "add_product_category",
  "update_product_category",
  "read_product_pricing_factor",
  "set_product_pricing_factor",
  "add_product_bom",
  "read_product_boms",
  "update_product_bom",
  "set_product_bom_status",
  "read_inventory_transactions",
  "add_inventory_transaction",
  "read_material_purchase_orders",
  "add_material_purchase_order",
  "update_material_purchase_order",
  "correct_material_purchase_order_item",
  "add_material_purchase_receipt",
  "read_supplier_invoices",
  "add_supplier_invoice",
  "update_supplier_invoice",
  "add_material_purchase_requisition",
  "read_material_purchase_requisitions",
  "update_material_purchase_requisition",
  "approve_material_purchase_requisition_planning",
  "approve_material_purchase_requisition_inventory_control",
  "approve_material_purchase_requisition_manager",
  "add_request_for_quotation",
  "read_request_for_quotations",
  "update_request_for_quotation",
  "add_legacy_issue_permit",
  "read_legacy_issue_permits",
  "update_legacy_issue_permit",
  "cancel_legacy_issue_permit",
  "restore_legacy_issue_permit",
  "add_legacy_receipt_permit",
  "read_audit_logs",
  "show_analytics",
] as const;

/**
 * App-only permissions used to gate planned sidebar entries before the matching
 * APIs exist on erp-server. Not assignable via role APIs until the server adds them.
 * Keep this list limited to `requiredPermission` values in
 * `components/global/inner-sidabar/components/config.ts`.
 */
export const NAV_PLACEHOLDER_PERMISSION_VALUES = [
  "read_inquiries",
  "read_previews",
  "read_offers",
  "read_receptions",
  "read_complaints",
  "read_production_plans",
  "read_trips",
  "read_deliveries",
  "read_installations",
  "read_service_agreements",
  "read_maintenance_orders",
] as const;

/**
 * Assignable permissions plus nav placeholders (app-wide permission union).
 * Same idea as `ITEM_COSTING_METHOD_VALUES` extending `COSTING_METHOD_VALUES`.
 */
export const APP_PERMISSION_VALUES = [...PERMISSION_VALUES, ...NAV_PLACEHOLDER_PERMISSION_VALUES] as const;

export type NavPlaceholderPermission = (typeof NAV_PLACEHOLDER_PERMISSION_VALUES)[number];
export type Permission = (typeof APP_PERMISSION_VALUES)[number];

export const PERMISSIONS = Object.fromEntries(
  APP_PERMISSION_VALUES.map((permission) => [permission.toUpperCase(), permission]),
) as {
  [K in Uppercase<Permission>]: Lowercase<K>;
};

/** Inventory report permissions — hub/sidebar visible if user has any. */
export const MATERIAL_REPORT_PERMISSIONS = [
  PERMISSIONS.READ_MATERIAL_INVENTORY_SUMMARY_REPORT,
  PERMISSIONS.READ_MATERIAL_CATEGORY_STATS_REPORT,
  PERMISSIONS.READ_LEGACY_ISSUE_PERMIT_SUMMARY_REPORT,
  PERMISSIONS.READ_MATERIAL_LEGACY_ISSUE_PERMIT_HISTORY_REPORT,
] as const;

/** Purchasing report permissions — hub/sidebar visible if user has any. */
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

/** All report permissions — /reports index visible if user has any. */
export const ALL_REPORT_PERMISSIONS = [
  ...MATERIAL_REPORT_PERMISSIONS,
  ...MATERIAL_PURCHASING_REPORT_PERMISSIONS,
  ...ACCOUNTING_REPORT_PERMISSIONS,
  ...PRODUCTION_REPORT_PERMISSIONS,
] as const;

// ================ Labels ================

export const PERMISSION_LABELS: LocalizedEntity<Permission> = {
  add_user: {
    value: "add_user",
    label: {
      en: "Add User",
      ar: "إضافة مستخدم",
    },
  },
  read_users: {
    value: "read_users",
    label: {
      en: "Read Users",
      ar: "عرض المستخدمين",
    },
  },
  lookup_users: {
    value: "lookup_users",
    label: {
      en: "Lookup Users",
      ar: "البحث عن المستخدمين",
    },
  },
  print_users_list: {
    value: "print_users_list",
    label: {
      en: "Print Users List",
      ar: "طباعة قائمة المستخدمين",
    },
  },
  update_user: {
    value: "update_user",
    label: {
      en: "Update User",
      ar: "تحديث المستخدم",
    },
  },
  delete_user: {
    value: "delete_user",
    label: {
      en: "Delete User",
      ar: "حذف المستخدم",
    },
  },
  add_role: {
    value: "add_role",
    label: {
      en: "Add Role",
      ar: "إضافة الدور",
    },
  },
  read_roles: {
    value: "read_roles",
    label: {
      en: "Read Roles",
      ar: "عرض الدور",
    },
  },
  update_role: {
    value: "update_role",
    label: {
      en: "Update Role",
      ar: "تحديث الدور",
    },
  },
  delete_role: {
    value: "delete_role",
    label: {
      en: "Delete Role",
      ar: "حذف الدور",
    },
  },
  show_analytics: {
    value: "show_analytics",
    label: {
      en: "Show Analytics",
      ar: "عرض التحليلات",
    },
  },
  read_departments: {
    value: "read_departments",
    label: {
      en: "Read Departments",
      ar: "عرض الأقسام",
    },
  },
  add_department: {
    value: "add_department",
    label: {
      en: "Add Department",
      ar: "إضافة قسم",
    },
  },
  update_department: {
    value: "update_department",
    label: {
      en: "Update Department",
      ar: "تحديث القسم",
    },
  },
  read_production_department_managers: {
    value: "read_production_department_managers",
    label: {
      en: "Read Production Department Managers",
      ar: "عرض مدراء أقسام الإنتاج",
    },
  },
  update_production_department_managers: {
    value: "update_production_department_managers",
    label: {
      en: "Update Production Department Managers",
      ar: "تحديث مدراء أقسام الإنتاج",
    },
  },
  read_suppliers: {
    value: "read_suppliers",
    label: {
      en: "Read Suppliers",
      ar: "عرض الموردين",
    },
  },
  add_supplier: {
    value: "add_supplier",
    label: {
      en: "Add Supplier",
      ar: "إضافة مورد",
    },
  },
  update_supplier: {
    value: "update_supplier",
    label: {
      en: "Update Supplier",
      ar: "تحديث المورد",
    },
  },
  print_suppliers_list: {
    value: "print_suppliers_list",
    label: {
      en: "Print Suppliers List",
      ar: "طباعة قائمة الموردين",
    },
  },
  print_supplier_quotation_request: {
    value: "print_supplier_quotation_request",
    label: {
      en: "Print Supplier Quotation Request",
      ar: "طباعة طلب عرض سعر",
    },
  },
  add_supplier_advance_payment_certificate: {
    value: "add_supplier_advance_payment_certificate",
    label: {
      en: "Add Supplier Advance Payment Certificate",
      ar: "إضافة شهادة دفعات مقدمة لمورد",
    },
  },
  read_supplier_advance_payment_certificates: {
    value: "read_supplier_advance_payment_certificates",
    label: {
      en: "Read Supplier Advance Payment Certificates",
      ar: "عرض شهادات الدفعات المقدمة للموردين",
    },
  },
  update_supplier_advance_payment_certificate: {
    value: "update_supplier_advance_payment_certificate",
    label: {
      en: "Update Supplier Advance Payment Certificate",
      ar: "تحديث شهادة دفعات مقدمة لمورد",
    },
  },
  delete_supplier_advance_payment_certificate: {
    value: "delete_supplier_advance_payment_certificate",
    label: {
      en: "Delete Supplier Advance Payment Certificate",
      ar: "حذف شهادة دفعات مقدمة لمورد",
    },
  },
  read_products: {
    value: "read_products",
    label: {
      en: "Read Products",
      ar: "عرض المنتجات",
    },
  },
  add_product: {
    value: "add_product",
    label: {
      en: "Add Product",
      ar: "إضافة منتج",
    },
  },
  update_product: {
    value: "update_product",
    label: {
      en: "Update Product",
      ar: "تحديث المنتج",
    },
  },
  print_products_list: {
    value: "print_products_list",
    label: {
      en: "Print Products List",
      ar: "طباعة قائمة المنتجات",
    },
  },
  add_product_category: {
    value: "add_product_category",
    label: {
      en: "Add Product Category",
      ar: "إضافة فئة منتج",
    },
  },
  update_product_category: {
    value: "update_product_category",
    label: {
      en: "Update Product Category",
      ar: "تحديث فئة منتج",
    },
  },
  read_product_pricing_factor: {
    value: "read_product_pricing_factor",
    label: {
      en: "Read Product Pricing Factor",
      ar: "عرض معامل تسعير المنتج",
    },
  },
  set_product_pricing_factor: {
    value: "set_product_pricing_factor",
    label: {
      en: "Set Product Pricing Factor",
      ar: "تعيين معامل تسعير المنتج",
    },
  },
  add_product_bom: {
    value: "add_product_bom",
    label: {
      en: "Add BOM",
      ar: "إضافة قائمة مواد",
    },
  },
  read_product_boms: {
    value: "read_product_boms",
    label: {
      en: "Read BOMs",
      ar: "عرض قوائم المواد",
    },
  },
  update_product_bom: {
    value: "update_product_bom",
    label: {
      en: "Update BOM",
      ar: "تحديث قائمة المواد",
    },
  },
  set_product_bom_status: {
    value: "set_product_bom_status",
    label: {
      en: "Set BOM Status",
      ar: "تعيين حالة قائمة المواد",
    },
  },
  read_customers: {
    value: "read_customers",
    label: {
      en: "Read Customers",
      ar: "عرض العملاء",
    },
  },
  add_customer: {
    value: "add_customer",
    label: {
      en: "Add Customer",
      ar: "إضافة عميل",
    },
  },
  update_customer: {
    value: "update_customer",
    label: {
      en: "Update Customer",
      ar: "تحديث العميل",
    },
  },
  merge_customers: {
    value: "merge_customers",
    label: {
      en: "Merge Customers",
      ar: "دمج العملاء",
    },
  },
  print_customers_list: {
    value: "print_customers_list",
    label: {
      en: "Print Customers List",
      ar: "طباعة قائمة العملاء",
    },
  },
  read_inquiries: {
    value: "read_inquiries",
    label: {
      en: "Read Inquiries",
      ar: "عرض الاستفسارات",
    },
  },
  read_previews: {
    value: "read_previews",
    label: {
      en: "Read Previews",
      ar: "عرض المعاينات",
    },
  },
  read_offers: {
    value: "read_offers",
    label: {
      en: "Read Offers",
      ar: "عرض العروض",
    },
  },
  read_contracts: {
    value: "read_contracts",
    label: {
      en: "Read Contract Reviews",
      ar: "عرض مراجعات العقود",
    },
  },
  add_legacy_contract: {
    value: "add_legacy_contract",
    label: {
      en: "Add Legacy Contract Review",
      ar: "إضافة مراجعة عقد مرحلية",
    },
  },
  update_legacy_contract: {
    value: "update_legacy_contract",
    label: {
      en: "Update Legacy Contract Review",
      ar: "تعديل مراجعة عقد مرحلية",
    },
  },
  read_receptions: {
    value: "read_receptions",
    label: {
      en: "Read Receptions",
      ar: "عرض الاستلامات",
    },
  },
  read_complaints: {
    value: "read_complaints",
    label: {
      en: "Read Complaints",
      ar: "عرض الشكاوي",
    },
  },
  read_production_plans: {
    value: "read_production_plans",
    label: {
      en: "Read Production Plans",
      ar: "عرض خطط الإنتاج",
    },
  },
  read_materials: {
    value: "read_materials",
    label: {
      en: "Read Materials",
      ar: "عرض المواد",
    },
  },
  add_material: {
    value: "add_material",
    label: {
      en: "Add Material",
      ar: "إضافة مادة",
    },
  },
  update_material: {
    value: "update_material",
    label: {
      en: "Update Material",
      ar: "تحديث المادة",
    },
  },
  delete_material: {
    value: "delete_material",
    label: {
      en: "Delete Material",
      ar: "حذف المادة",
    },
  },
  read_deleted_materials: {
    value: "read_deleted_materials",
    label: {
      en: "View Deleted Materials",
      ar: "عرض الأصناف المحذوفة",
    },
  },
  restore_material: {
    value: "restore_material",
    label: {
      en: "Restore Material",
      ar: "استعادة الصنف",
    },
  },
  merge_materials: {
    value: "merge_materials",
    label: {
      en: "Merge Materials",
      ar: "دمج المواد",
    },
  },
  set_material_market_price: {
    value: "set_material_market_price",
    label: {
      en: "Set Material Market Price",
      ar: "تعيين سعر السوق للمادة",
    },
  },
  set_material_type: {
    value: "set_material_type",
    label: {
      en: "Set Material Type",
      ar: "تعيين نوع المادة",
    },
  },
  print_materials_list: {
    value: "print_materials_list",
    label: {
      en: "Print Materials List",
      ar: "طباعة قائمة المواد",
    },
  },
  add_material_category: {
    value: "add_material_category",
    label: {
      en: "Add Material Category",
      ar: "إضافة فئة مادة",
    },
  },
  update_material_category: {
    value: "update_material_category",
    label: {
      en: "Update Material Category",
      ar: "تحديث فئة مادة",
    },
  },
  add_material_unit_conversion: {
    value: "add_material_unit_conversion",
    label: {
      en: "Add Material Unit Conversion",
      ar: "إضافة تحويل وحدة مادة",
    },
  },
  update_material_unit_conversion: {
    value: "update_material_unit_conversion",
    label: {
      en: "Update Material Unit Conversion",
      ar: "تحديث تحويل وحدة مادة",
    },
  },
  use_unit_conversion_tool: {
    value: "use_unit_conversion_tool",
    label: {
      en: "Use Unit Calculator",
      ar: "استخدام حاسبة الوحدات",
    },
  },
  add_manufactured_material_bom: {
    value: "add_manufactured_material_bom",
    label: {
      en: "Add Manufactured Material BOM",
      ar: "إضافة قائمة مواد مادة مصنعة",
    },
  },
  read_manufactured_material_boms: {
    value: "read_manufactured_material_boms",
    label: {
      en: "Read Manufactured Material BOMs",
      ar: "عرض قوائم مواد المواد المصنعة",
    },
  },
  update_manufactured_material_bom: {
    value: "update_manufactured_material_bom",
    label: {
      en: "Update Manufactured Material BOM",
      ar: "تحديث قائمة مواد مادة مصنعة",
    },
  },
  delete_manufactured_material_bom: {
    value: "delete_manufactured_material_bom",
    label: {
      en: "Delete Manufactured Material BOM",
      ar: "حذف بند قائمة مواد مادة مصنعة",
    },
  },

  read_inventory_transactions: {
    value: "read_inventory_transactions",
    label: {
      en: "Read Inventory Transactions",
      ar: "عرض حركات المخزون",
    },
  },
  add_inventory_transaction: {
    value: "add_inventory_transaction",
    label: {
      en: "Add Inventory Transaction",
      ar: "إنشاء إذن مخزون",
    },
  },
  add_legacy_issue_permit: {
    value: "add_legacy_issue_permit",
    label: {
      en: "Add Legacy Issue Permit",
      ar: "إنشاء إذن صرف مرحلي",
    },
  },
  read_legacy_issue_permits: {
    value: "read_legacy_issue_permits",
    label: {
      en: "Read Legacy Issue Permits",
      ar: "عرض أذونات الصرف المرحلية",
    },
  },
  update_legacy_issue_permit: {
    value: "update_legacy_issue_permit",
    label: {
      en: "Update Legacy Issue Permit",
      ar: "تحديث إذن صرف مرحلي",
    },
  },
  cancel_legacy_issue_permit: {
    value: "cancel_legacy_issue_permit",
    label: {
      en: "Cancel Legacy Issue Permit",
      ar: "إلغاء إذن صرف",
    },
  },
  restore_legacy_issue_permit: {
    value: "restore_legacy_issue_permit",
    label: {
      en: "Restore Legacy Issue Permit",
      ar: "استعادة إذن صرف",
    },
  },
  add_legacy_receipt_permit: {
    value: "add_legacy_receipt_permit",
    label: {
      en: "Add Legacy Receipt Permit",
      ar: "إنشاء إذن إضافة مرحلي",
    },
  },
  read_material_purchase_orders: {
    value: "read_material_purchase_orders",
    label: {
      en: "Read Material Purchase Orders",
      ar: "عرض أوامر توريد المواد",
    },
  },
  add_material_purchase_order: {
    value: "add_material_purchase_order",
    label: {
      en: "Add Material Purchase Order",
      ar: "إنشاء أمر توريد مواد",
    },
  },
  update_material_purchase_order: {
    value: "update_material_purchase_order",
    label: {
      en: "Update Material Purchase Order",
      ar: "تحديث أمر توريد مواد",
    },
  },
  correct_material_purchase_order_item: {
    value: "correct_material_purchase_order_item",
    label: {
      en: "Correct Material Purchase Order Item",
      ar: "تصحيح بند أمر توريد مواد",
    },
  },
  add_material_purchase_receipt: {
    value: "add_material_purchase_receipt",
    label: {
      en: "Add Material Purchase Receipt",
      ar: "إنشاء سند استلام مواد",
    },
  },
  read_supplier_invoices: {
    value: "read_supplier_invoices",
    label: {
      en: "Read Supplier Invoices",
      ar: "عرض فواتير الموردين",
    },
  },
  add_supplier_invoice: {
    value: "add_supplier_invoice",
    label: {
      en: "Add Supplier Invoice",
      ar: "إضافة فاتورة مورد",
    },
  },
  update_supplier_invoice: {
    value: "update_supplier_invoice",
    label: {
      en: "Update Supplier Invoice",
      ar: "تحديث فاتورة مورد",
    },
  },
  add_material_purchase_requisition: {
    value: "add_material_purchase_requisition",
    label: {
      en: "Add Material Purchase Requisition",
      ar: "إنشاء طلب شراء مواد",
    },
  },
  read_material_purchase_requisitions: {
    value: "read_material_purchase_requisitions",
    label: {
      en: "Read Material Purchase Requisitions",
      ar: "عرض طلبات شراء المواد",
    },
  },
  update_material_purchase_requisition: {
    value: "update_material_purchase_requisition",
    label: {
      en: "Update Material Purchase Requisition",
      ar: "تحديث طلب شراء مواد",
    },
  },
  approve_material_purchase_requisition_planning: {
    value: "approve_material_purchase_requisition_planning",
    label: {
      en: "Approve/Reject Material Purchase Requisition (Planning)",
      ar: "اعتماد/رفض طلب شراء مواد (التخطيط والمتابعة)",
    },
  },
  approve_material_purchase_requisition_inventory_control: {
    value: "approve_material_purchase_requisition_inventory_control",
    label: {
      en: "Approve/Reject Material Purchase Requisition (Inventory Control)",
      ar: "اعتماد/رفض طلب شراء مواد (مراقبة المخزون)",
    },
  },
  approve_material_purchase_requisition_manager: {
    value: "approve_material_purchase_requisition_manager",
    label: {
      en: "Approve/Reject Material Purchase Requisition (Manager)",
      ar: "اعتماد/رفض طلب شراء مواد (المدير)",
    },
  },
  add_request_for_quotation: {
    value: "add_request_for_quotation",
    label: {
      en: "Add Request for Quotation",
      ar: "إنشاء طلب عرض سعر",
    },
  },
  read_request_for_quotations: {
    value: "read_request_for_quotations",
    label: {
      en: "Read Requests for Quotation",
      ar: "عرض طلبات عروض الأسعار",
    },
  },
  update_request_for_quotation: {
    value: "update_request_for_quotation",
    label: {
      en: "Update Request for Quotation",
      ar: "تحديث طلب عرض سعر",
    },
  },
  read_trips: {
    value: "read_trips",
    label: {
      en: "Read Trips",
      ar: "عرض الرحلات",
    },
  },
  read_deliveries: {
    value: "read_deliveries",
    label: {
      en: "Read Deliveries",
      ar: "عرض التسليمات",
    },
  },
  read_installations: {
    value: "read_installations",
    label: {
      en: "Read Installations",
      ar: "عرض التركيبات",
    },
  },
  read_service_agreements: {
    value: "read_service_agreements",
    label: {
      en: "Read Service Agreements",
      ar: "عرض اتفاقيات الخدمة",
    },
  },
  read_maintenance_orders: {
    value: "read_maintenance_orders",
    label: {
      en: "Read Maintenance Orders",
      ar: "عرض أوامر الصيانة",
    },
  },
  read_material_inventory_summary_report: {
    value: "read_material_inventory_summary_report",
    label: {
      en: "Read Inventory Summary Report",
      ar: "عرض تقرير ملخص المخزون",
    },
  },
  read_material_category_stats_report: {
    value: "read_material_category_stats_report",
    label: {
      en: "Read Inventory Category Stats Report",
      ar: "عرض تقرير إحصائيات فئة المخزون",
    },
  },
  read_legacy_issue_permit_summary_report: {
    value: "read_legacy_issue_permit_summary_report",
    label: {
      en: "Read Legacy Issue Permit Summary Report",
      ar: "عرض تقرير ملخص أذونات الصرف المرحلية",
    },
  },
  read_material_legacy_issue_permit_history_report: {
    value: "read_material_legacy_issue_permit_history_report",
    label: {
      en: "Read Legacy Material Issue Permit History Report",
      ar: "عرض تقرير تاريخ أذونات الصرف المرحلية للمادة",
    },
  },
  read_material_purchasing_spending_summary_report: {
    value: "read_material_purchasing_spending_summary_report",
    label: {
      en: "Read Purchases Summary Report",
      ar: "عرض تقرير ملخص المشتريات",
    },
  },
  read_material_purchasing_price_history_report: {
    value: "read_material_purchasing_price_history_report",
    label: {
      en: "Read Price History Report",
      ar: "عرض تقرير تاريخ الأسعار",
    },
  },
  read_material_purchasing_category_stats_report: {
    value: "read_material_purchasing_category_stats_report",
    label: {
      en: "Read Purchasing by Category Report",
      ar: "عرض تقرير المشتريات حسب الفئة",
    },
  },
  read_material_purchasing_subcategory_stats_report: {
    value: "read_material_purchasing_subcategory_stats_report",
    label: {
      en: "Read Purchasing by Subcategory Report",
      ar: "عرض تقرير المشتريات حسب الفئة الفرعية",
    },
  },
  read_material_purchasing_supplier_stats_report: {
    value: "read_material_purchasing_supplier_stats_report",
    label: {
      en: "Read Purchasing by Supplier Report",
      ar: "عرض تقرير المشتريات حسب المورد",
    },
  },
  read_material_purchasing_supplier_comparison_report: {
    value: "read_material_purchasing_supplier_comparison_report",
    label: {
      en: "Read Supplier Comparison Report",
      ar: "عرض تقرير مقارنة الموردين",
    },
  },
  read_material_purchasing_total_amount_mismatches_report: {
    value: "read_material_purchasing_total_amount_mismatches_report",
    label: {
      en: "Read Invoice Total Variance Report",
      ar: "عرض تقرير انحراف إجمالي الفاتورة",
    },
  },
  read_material_purchasing_price_outliers_report: {
    value: "read_material_purchasing_price_outliers_report",
    label: {
      en: "Read Price Outliers Report",
      ar: "عرض تقرير انحراف أسعار الشراء",
    },
  },
  read_material_purchasing_average_price_gaps_report: {
    value: "read_material_purchasing_average_price_gaps_report",
    label: {
      en: "Read Average Price Gaps Report",
      ar: "عرض تقرير فروقات السعر المتوسط",
    },
  },
  read_material_purchasing_requisition_follow_up_report: {
    value: "read_material_purchasing_requisition_follow_up_report",
    label: {
      en: "Read Purchase Requisition Follow-up Report",
      ar: "عرض تقرير متابعة طلبات الشراء",
    },
  },
  download_material_purchasing_requisition_follow_up_report: {
    value: "download_material_purchasing_requisition_follow_up_report",
    label: {
      en: "Download Purchase Requisition Follow-up Excel",
      ar: "تحميل تقرير متابعة طلبات الشراء إكسل",
    },
  },
  read_material_purchasing_requisition_history_report: {
    value: "read_material_purchasing_requisition_history_report",
    label: {
      en: "Read Material Requisition History Report",
      ar: "عرض تقرير تاريخ طلبات شراء المادة",
    },
  },
  read_accounting_supplier_invoices_report: {
    value: "read_accounting_supplier_invoices_report",
    label: {
      en: "Read Accounting Supplier Invoices Report",
      ar: "عرض تقرير فواتير الموردين للحسابات",
    },
  },
  read_product_bom_follow_up_report: {
    value: "read_product_bom_follow_up_report",
    label: {
      en: "Read Product BOM Follow-up Report",
      ar: "عرض تقرير متابعة قوائم مواد المنتجات",
    },
  },
  read_audit_logs: {
    value: "read_audit_logs",
    label: {
      en: "Read Audit Logs",
      ar: "عرض سجلات التدقيق",
    },
  },
};

export const PERMISSION_LABELS_LIST = Object.values(PERMISSION_LABELS);

// ================ Helpers ================

export function getPermissionLabel(permission: Permission, locale: Locale) {
  if (!PERMISSION_LABELS[permission]) {
    console.warn(`Permission \`${permission}\` does not exist in predefined labels.`);
    return permission; // Return the value itself
  } else return translate(locale, PERMISSION_LABELS[permission].label.en, PERMISSION_LABELS[permission].label.ar);
}

export function isValidPermission(permission: string): permission is Permission {
  return (APP_PERMISSION_VALUES as readonly string[]).includes(permission);
}

// ================ Domains ================

export type PermissionDomain =
  | "general"
  | "sales"
  | "engineering"
  | "production"
  | "warehouse"
  | "procurement"
  | "fulfillment"
  | "maintenance"
  | "reports"
  | "analytics";

export type PermissionDomainGroup = {
  domain: PermissionDomain;
  label: { en: string; ar: string };
  permissions: Permission[];
};

/** Permission groups aligned with sidebar domains. */
export const PERMISSION_DOMAIN_GROUPS: PermissionDomainGroup[] = [
  {
    domain: "general",
    label: { en: "General", ar: "عام" },
    permissions: [
      "add_user",
      "read_users",
      "lookup_users",
      "print_users_list",
      "update_user",
      "delete_user",
      "add_role",
      "read_roles",
      "update_role",
      "delete_role",
      "add_department",
      "read_departments",
      "update_department",
      "read_audit_logs",
    ],
  },
  {
    domain: "sales",
    label: { en: "Sales & Customers", ar: "المبيعات والعملاء" },
    // Nav placeholders (read_inquiries, read_previews, …) are omitted; not assignable via role APIs yet.
    permissions: [
      "add_customer",
      "read_customers",
      "update_customer",
      "merge_customers",
      "print_customers_list",
      "read_contracts",
      "add_legacy_contract",
      "update_legacy_contract",
    ],
  },
  {
    domain: "engineering",
    label: { en: "Products & Engineering", ar: "المنتجات والهندسة" },
    permissions: [
      "read_products",
      "add_product",
      "update_product",
      "print_products_list",
      "add_product_category",
      "update_product_category",
      "read_product_pricing_factor",
      "set_product_pricing_factor",
      "add_product_bom",
      "read_product_boms",
      "update_product_bom",
      "set_product_bom_status",
    ],
  },
  {
    domain: "production",
    label: { en: "Production", ar: "الإنتاج" },
    // read_production_plans is a nav placeholder only (not listed here until it is in PERMISSION_VALUES).
    permissions: ["read_production_department_managers", "update_production_department_managers"],
  },
  {
    domain: "warehouse",
    label: { en: "Warehouse", ar: "المخازن" },
    permissions: [
      "read_materials",
      "add_material",
      "update_material",
      "delete_material",
      "read_deleted_materials",
      "restore_material",
      "merge_materials",
      "set_material_market_price",
      "set_material_type",
      "print_materials_list",
      "add_material_category",
      "update_material_category",
      "add_material_unit_conversion",
      "update_material_unit_conversion",
      "use_unit_conversion_tool",
      "add_manufactured_material_bom",
      "read_manufactured_material_boms",
      "update_manufactured_material_bom",
      "delete_manufactured_material_bom",
      "read_inventory_transactions",
      "add_inventory_transaction",
      "add_legacy_issue_permit",
      "read_legacy_issue_permits",
      "update_legacy_issue_permit",
      "cancel_legacy_issue_permit",
      "restore_legacy_issue_permit",
      "add_legacy_receipt_permit",
    ],
  },
  {
    domain: "procurement",
    label: { en: "Procurement", ar: "المشتريات" },
    permissions: [
      "add_supplier",
      "read_suppliers",
      "update_supplier",
      "print_suppliers_list",
      "print_supplier_quotation_request",
      "add_supplier_advance_payment_certificate",
      "read_supplier_advance_payment_certificates",
      "update_supplier_advance_payment_certificate",
      "delete_supplier_advance_payment_certificate",
      "add_material_purchase_requisition",
      "read_material_purchase_requisitions",
      "update_material_purchase_requisition",
      "approve_material_purchase_requisition_planning",
      "approve_material_purchase_requisition_inventory_control",
      "approve_material_purchase_requisition_manager",
      "add_request_for_quotation",
      "read_request_for_quotations",
      "update_request_for_quotation",
      "read_material_purchase_orders",
      "add_material_purchase_order",
      "update_material_purchase_order",
      "correct_material_purchase_order_item",
      "add_material_purchase_receipt",
      "read_supplier_invoices",
      "add_supplier_invoice",
      "update_supplier_invoice",
    ],
  },
  {
    domain: "reports",
    label: { en: "Reports", ar: "التقارير" },
    permissions: [
      "read_material_inventory_summary_report",
      "read_material_category_stats_report",
      "read_legacy_issue_permit_summary_report",
      "read_material_legacy_issue_permit_history_report",
      "read_material_purchasing_spending_summary_report",
      "read_material_purchasing_price_history_report",
      "read_material_purchasing_category_stats_report",
      "read_material_purchasing_subcategory_stats_report",
      "read_material_purchasing_supplier_stats_report",
      "read_material_purchasing_supplier_comparison_report",
      "read_material_purchasing_total_amount_mismatches_report",
      "read_material_purchasing_price_outliers_report",
      "read_material_purchasing_average_price_gaps_report",
      "read_material_purchasing_requisition_follow_up_report",
      "download_material_purchasing_requisition_follow_up_report",
      "read_material_purchasing_requisition_history_report",
      "read_accounting_supplier_invoices_report",
      "read_product_bom_follow_up_report",
    ],
  },
  {
    domain: "analytics",
    label: { en: "Analytics", ar: "التحليلات" },
    permissions: ["show_analytics"],
  },
];
