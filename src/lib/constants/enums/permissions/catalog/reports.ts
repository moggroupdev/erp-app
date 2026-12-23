import type { PermissionDomainDefinition } from "../types";

export const REPORTS_DOMAIN = {
  domain: "reports",
  label: { en: "Reports", ar: "التقارير" },
  resources: [
    {
      key: "inventory",
      label: { en: "Inventory", ar: "المخزون" },
      permissions: {
        read_material_inventory_summary_report: {
          en: "View inventory summary report",
          ar: "عرض تقرير ملخص المخزون",
        },
        read_material_category_stats_report: {
          en: "View inventory category stats report",
          ar: "عرض تقرير إحصائيات فئة المخزون",
        },
        read_legacy_issue_permit_summary_report: {
          en: "View legacy issue permit summary report",
          ar: "عرض تقرير ملخص أذونات الصرف المرحلية",
        },
        read_material_legacy_issue_permit_history_report: {
          en: "View legacy material issue permit history report",
          ar: "عرض تقرير تاريخ أذونات الصرف المرحلية للمادة",
        },
        read_material_current_quantities_report: {
          en: "View material current quantities report",
          ar: "عرض تقرير الكميات الحالية للمواد",
        },
        read_material_stock_card_report: {
          en: "View material stock card report",
          ar: "عرض تقرير بطاقة مخزون المادة",
        },
        read_material_current_quantities_legacy_report: {
          en: "View material current quantities report (legacy permits)",
          ar: "عرض تقرير الكميات الحالية للمواد (أذونات الصرف المرحلية)",
        },
        read_material_stock_card_legacy_report: {
          en: "View material stock card report (legacy permits)",
          ar: "عرض تقرير بطاقة مخزون المادة (أذونات الصرف المرحلية)",
        },
      },
    },
    {
      key: "purchases",
      label: { en: "Purchases", ar: "المشتريات" },
      permissions: {
        read_material_purchasing_spending_summary_report: {
          en: "View purchases summary report",
          ar: "عرض تقرير ملخص المشتريات",
        },
        read_material_purchasing_price_history_report: {
          en: "View price history report",
          ar: "عرض تقرير تاريخ الأسعار",
        },
        read_material_purchasing_category_stats_report: {
          en: "View purchasing by category report",
          ar: "عرض تقرير المشتريات حسب الفئة",
        },
        read_material_purchasing_subcategory_stats_report: {
          en: "View purchasing by subcategory report",
          ar: "عرض تقرير المشتريات حسب الفئة الفرعية",
        },
        read_material_purchasing_supplier_stats_report: {
          en: "View purchasing by supplier report",
          ar: "عرض تقرير المشتريات حسب المورد",
        },
        read_material_purchasing_supplier_comparison_report: {
          en: "View supplier comparison report",
          ar: "عرض تقرير مقارنة الموردين",
        },
        read_material_purchasing_total_amount_mismatches_report: {
          en: "View invoice total variance report",
          ar: "عرض تقرير انحراف إجمالي الفاتورة",
        },
        read_material_purchasing_price_outliers_report: {
          en: "View price outliers report",
          ar: "عرض تقرير انحراف أسعار الشراء",
        },
        read_material_purchasing_average_price_gaps_report: {
          en: "View average price gaps report",
          ar: "عرض تقرير فروقات السعر المتوسط",
        },
        read_material_purchasing_requisition_follow_up_report: {
          en: "View purchase requisition follow-up report",
          ar: "عرض تقرير متابعة طلبات الشراء",
        },
        read_material_purchasing_requisition_history_report: {
          en: "View material requisition history report",
          ar: "عرض تقرير تاريخ طلبات شراء المادة",
        },
        download_material_purchasing_requisition_follow_up_report: {
          en: "Download purchase requisition follow-up report",
          ar: "تحميل تقرير متابعة طلبات الشراء",
        },
      },
    },
    {
      key: "accounting",
      label: { en: "Accounting", ar: "الحسابات" },
      permissions: {
        read_accounting_supplier_invoices_report: {
          en: "View accounting supplier invoices report",
          ar: "عرض تقرير فواتير الموردين للحسابات",
        },
      },
    },
    {
      key: "production",
      label: { en: "Production", ar: "الإنتاج" },
      permissions: {
        read_product_bom_follow_up_report: {
          en: "View product BOM follow-up report",
          ar: "عرض تقرير متابعة قوائم مواد المنتجات",
        },
      },
    },
    {
      key: "sales",
      label: { en: "Sales", ar: "المبيعات" },
      permissions: {
        read_sales_contracts_summary_report: {
          en: "View sales contract reviews summary report",
          ar: "عرض تقرير ملخص مراجعات العقود للمبيعات",
        },
        read_sales_item_sales_report: {
          en: "View sales item sales report",
          ar: "عرض تقرير مبيعات الأصناف",
        },
        read_sales_product_history_report: {
          en: "View sales product history report",
          ar: "عرض تقرير تاريخ مبيعات المنتج",
        },
        read_sales_customer_report: {
          en: "View sales customer report",
          ar: "عرض تقرير مبيعات العميل",
        },
        read_sales_contract_reception_report: {
          en: "View sales contract review follow-up report",
          ar: "عرض تقرير متابعة مراجعات العقود",
        },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
