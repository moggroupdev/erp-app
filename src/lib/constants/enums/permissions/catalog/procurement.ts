import type { PermissionDomainDefinition } from "../types";

export const PROCUREMENT_DOMAIN = {
  domain: "procurement",
  label: { en: "Procurement", ar: "المشتريات" },
  resources: [
    {
      key: "suppliers",
      label: { en: "Suppliers", ar: "الموردون" },
      permissions: {
        read_suppliers: { en: "View suppliers", ar: "عرض الموردين" },
        add_supplier: { en: "Add supplier", ar: "إضافة مورد" },
        update_supplier: { en: "Update supplier", ar: "تحديث مورد" },
        print_suppliers_list: { en: "Print suppliers list", ar: "طباعة قائمة الموردين" },
      },
    },
    {
      key: "advance_payment_certificates",
      label: { en: "Advance payment certificates", ar: "شهادات الدفعات المقدمة" },
      permissions: {
        read_supplier_advance_payment_certificates: {
          en: "View supplier advance payment certificates",
          ar: "عرض شهادات الدفعات المقدمة للموردين",
        },
        add_supplier_advance_payment_certificate: {
          en: "Add supplier advance payment certificate",
          ar: "إضافة شهادة دفعات مقدمة لمورد",
        },
        update_supplier_advance_payment_certificate: {
          en: "Update supplier advance payment certificate",
          ar: "تحديث شهادة دفعات مقدمة لمورد",
        },
        delete_supplier_advance_payment_certificate: {
          en: "Delete supplier advance payment certificate",
          ar: "حذف شهادة دفعات مقدمة لمورد",
        },
      },
    },
    {
      key: "purchase_requisitions",
      label: { en: "Purchase requisitions", ar: "طلبات شراء الخامات" },
      permissions: {
        read_material_purchase_requisitions: {
          en: "View material purchase requisitions",
          ar: "عرض طلبات شراء الخامات",
        },
        add_material_purchase_requisition: {
          en: "Add material purchase requisition",
          ar: "إضافة طلب شراء خامات",
        },
        update_material_purchase_requisition: {
          en: "Update material purchase requisition",
          ar: "تحديث طلب شراء خامات",
        },
        approve_material_purchase_requisition_planning: {
          en: "Approve material purchase requisition (planning)",
          ar: "اعتماد طلب شراء خامات (التخطيط والمتابعة)",
        },
        approve_material_purchase_requisition_inventory_control: {
          en: "Approve material purchase requisition (inventory control)",
          ar: "اعتماد طلب شراء خامات (مراقبة المخزون)",
        },
        approve_material_purchase_requisition_manager: {
          en: "Approve material purchase requisition (manager)",
          ar: "اعتماد طلب شراء خامات (المدير)",
        },
      },
    },
    {
      key: "requests_for_quotation",
      label: { en: "Requests for quotation", ar: "طلبات عروض الأسعار" },
      permissions: {
        read_request_for_quotations: {
          en: "View requests for quotation",
          ar: "عرض طلبات عروض الأسعار",
        },
        add_request_for_quotation: { en: "Add request for quotation", ar: "إضافة طلب عرض سعر" },
        update_request_for_quotation: {
          en: "Update request for quotation",
          ar: "تحديث طلب عرض سعر",
        },
        print_supplier_quotation_request: {
          en: "Print supplier quotation request",
          ar: "طباعة طلب عرض سعر",
        },
      },
    },
    {
      key: "purchase_orders_and_receipts",
      label: { en: "Purchase orders & receipts", ar: "أوامر توريد الخامات والاستلام" },
      permissions: {
        read_material_purchase_orders: {
          en: "View material purchase orders",
          ar: "عرض أوامر توريد الخامات",
        },
        add_material_purchase_order: {
          en: "Add material purchase order",
          ar: "إضافة أمر توريد خامات",
        },
        update_material_purchase_order: {
          en: "Update material purchase order",
          ar: "تحديث أمر توريد خامات",
        },
        correct_material_purchase_order_item: {
          en: "Correct material purchase order item",
          ar: "تصحيح بند أمر توريد خامات",
        },
        add_material_purchase_receipt: {
          en: "Add material purchase receipt",
          ar: "إضافة سند استلام خامات",
        },
      },
    },
    {
      key: "supplier_invoices",
      label: { en: "Supplier invoices", ar: "فواتير الموردين" },
      permissions: {
        read_supplier_invoices: { en: "View supplier invoices", ar: "عرض فواتير الموردين" },
        add_supplier_invoice: { en: "Add supplier invoice", ar: "إضافة فاتورة مورد" },
        update_supplier_invoice: { en: "Update supplier invoice", ar: "تحديث فاتورة مورد" },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
