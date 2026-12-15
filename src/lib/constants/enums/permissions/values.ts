/**
 * Keep aligned with erp-server `src/utils/constants.ts` → `PERMISSION_VALUES`.
 * Do not invent values here; planned sidebar-only gates go in `NAV_PLACEHOLDER_PERMISSION_VALUES`.
 * Labels and grouping live in the permission catalog (`catalog/`), not in this list.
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
  "read_customer_receptions",
  "add_customer_reception",
  "update_customer_reception",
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
  "read_sales_contracts_summary_report",
  "read_sales_item_sales_report",
  "read_sales_product_history_report",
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
  "lookup_legacy_issue_permit_sst_header",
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

export type AssignablePermission = (typeof PERMISSION_VALUES)[number];
export type NavPlaceholderPermission = (typeof NAV_PLACEHOLDER_PERMISSION_VALUES)[number];
export type Permission = (typeof APP_PERMISSION_VALUES)[number];

export const PERMISSIONS = Object.fromEntries(
  APP_PERMISSION_VALUES.map((permission) => [permission.toUpperCase(), permission]),
) as {
  [K in Uppercase<Permission>]: Lowercase<K>;
};
