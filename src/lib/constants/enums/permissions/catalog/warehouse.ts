import type { PermissionDomainDefinition } from "../types";

export const WAREHOUSE_DOMAIN = {
  domain: "warehouse",
  label: { en: "Warehouse", ar: "المخازن" },
  resources: [
    {
      key: "materials",
      label: { en: "Materials", ar: "المواد" },
      permissions: {
        read_materials: { en: "View materials", ar: "عرض المواد" },
        add_material: { en: "Add material", ar: "إضافة مادة" },
        update_material: { en: "Update material", ar: "تحديث مادة" },
        delete_material: { en: "Delete material", ar: "حذف مادة" },
        read_deleted_materials: { en: "View deleted materials", ar: "عرض المواد المحذوفة" },
        restore_material: { en: "Restore material", ar: "استعادة مادة" },
        merge_materials: { en: "Merge materials", ar: "دمج المواد" },
        set_material_market_price: { en: "Set material market price", ar: "تعيين سعر السوق للمادة" },
        set_material_type: { en: "Set material type", ar: "تعيين نوع المادة" },
        print_materials_list: { en: "Print materials list", ar: "طباعة قائمة المواد" },
      },
    },
    {
      key: "material_categories",
      label: { en: "Material categories", ar: "فئات المواد" },
      permissions: {
        add_material_category: { en: "Add material category", ar: "إضافة فئة مادة" },
        update_material_category: { en: "Update material category", ar: "تحديث فئة مادة" },
      },
    },
    {
      key: "unit_conversions",
      label: { en: "Unit conversions", ar: "تحويلات الوحدات" },
      permissions: {
        add_material_unit_conversion: { en: "Add material unit conversion", ar: "إضافة تحويل وحدة مادة" },
        update_material_unit_conversion: {
          en: "Update material unit conversion",
          ar: "تحديث تحويل وحدة مادة",
        },
      },
    },
    {
      key: "unit_calculator",
      label: { en: "Unit calculator", ar: "حاسبة الوحدات" },
      permissions: {
        use_unit_conversion_tool: { en: "Use unit calculator", ar: "استخدام حاسبة الوحدات" },
      },
    },
    {
      key: "manufactured_material_boms",
      label: { en: "Manufactured material BOMs", ar: "قوائم مواد المواد المصنعة" },
      permissions: {
        read_manufactured_material_boms: {
          en: "View manufactured material BOMs",
          ar: "عرض قوائم مواد المواد المصنعة",
        },
        add_manufactured_material_bom: {
          en: "Add manufactured material BOM",
          ar: "إضافة قائمة مواد مادة مصنعة",
        },
        update_manufactured_material_bom: {
          en: "Update manufactured material BOM",
          ar: "تحديث قائمة مواد مادة مصنعة",
        },
        delete_manufactured_material_bom: {
          en: "Delete manufactured material BOM",
          ar: "حذف قائمة مواد مادة مصنعة",
        },
      },
    },
    {
      key: "inventory_transactions",
      label: { en: "Inventory transactions", ar: "حركات المخزون" },
      permissions: {
        read_inventory_transactions: { en: "View inventory transactions", ar: "عرض حركات المخزون" },
        add_inventory_transaction: { en: "Add inventory transaction", ar: "إضافة حركة مخزون" },
      },
    },
    {
      key: "legacy_issue_permits",
      label: { en: "Legacy issue permits", ar: "أذونات الصرف المرحلية" },
      permissions: {
        read_legacy_issue_permits: { en: "View legacy issue permits", ar: "عرض أذونات الصرف المرحلية" },
        lookup_legacy_issue_permit_sst_header: {
          en: "Look up SST issue permit header",
          ar: "البحث عن ترويسة إذن صرف SST",
        },
        add_legacy_issue_permit: { en: "Add legacy issue permit", ar: "إضافة إذن صرف مرحلي" },
        update_legacy_issue_permit: { en: "Update legacy issue permit", ar: "تحديث إذن صرف مرحلي" },
        cancel_legacy_issue_permit: { en: "Cancel legacy issue permit", ar: "إلغاء إذن صرف مرحلي" },
        restore_legacy_issue_permit: { en: "Restore legacy issue permit", ar: "استعادة إذن صرف مرحلي" },
      },
    },
    {
      key: "legacy_receipt_permits",
      label: { en: "Legacy receipt permits", ar: "أذونات الإضافة المرحلية" },
      permissions: {
        add_legacy_receipt_permit: { en: "Add legacy receipt permit", ar: "إضافة إذن إضافة مرحلي" },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
