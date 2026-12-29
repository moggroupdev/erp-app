import type { PermissionDomainDefinition } from "../types";

export const SALES_DOMAIN = {
  domain: "sales",
  label: { en: "Sales & Customers", ar: "المبيعات والعملاء" },
  resources: [
    {
      key: "customers",
      label: { en: "Customers", ar: "العملاء" },
      permissions: {
        read_customers: { en: "View customers", ar: "عرض العملاء" },
        add_customer: { en: "Add customer", ar: "إضافة عميل" },
        update_customer: { en: "Update customer", ar: "تحديث عميل" },
        merge_customers: { en: "Merge customers", ar: "دمج العملاء" },
        print_customers_list: { en: "Print customers list", ar: "طباعة قائمة العملاء" },
      },
    },
    {
      key: "contract_reviews",
      label: { en: "Contract reviews", ar: "مراجعات العقود" },
      permissions: {
        read_contracts: { en: "View contract reviews", ar: "عرض مراجعات العقود" },
        add_legacy_contract: { en: "Add legacy contract review", ar: "إضافة مراجعة عقد مرحلية" },
        update_legacy_contract: { en: "Update legacy contract review", ar: "تحديث مراجعة عقد مرحلية" },
        update_legacy_contract_item: {
          en: "Update legacy contract review line",
          ar: "تحديث بند مراجعة عقد مرحلية",
        },
        cancel_contract: { en: "Cancel contract review", ar: "إلغاء مراجعة العقد" },
        read_contract_boq: { en: "Generate contract review BOQ", ar: "توليد جداول كميات مراجعة العقد" },
      },
    },
    {
      key: "customer_receptions",
      label: { en: "Customer receptions", ar: "استلامات العملاء" },
      permissions: {
        read_customer_receptions: { en: "View customer receptions", ar: "عرض استلامات العملاء" },
        add_customer_reception: { en: "Add customer reception", ar: "إضافة استلام عميل" },
        update_customer_reception: { en: "Update customer reception", ar: "تحديث استلام عميل" },
      },
    },
    {
      key: "customer_returns",
      label: { en: "Customer returns", ar: "ارتجاعات العملاء" },
      permissions: {
        read_customer_returns: { en: "View customer returns", ar: "عرض ارتجاعات العملاء" },
        add_customer_return: { en: "Add customer return", ar: "إضافة ارتجاع عميل" },
        update_customer_return: { en: "Update customer return", ar: "تحديث ارتجاع عميل" },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
