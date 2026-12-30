import type { PermissionDomainDefinition } from "../types";

export const PRODUCTION_DOMAIN = {
  domain: "production",
  label: { en: "Production", ar: "الإنتاج" },
  resources: [
    {
      key: "production_plans",
      label: { en: "Production plans", ar: "خطط الإنتاج" },
      permissions: {
        read_production_plans: { en: "View production plans", ar: "عرض خطط الإنتاج" },
        add_production_plan_batch: { en: "Add production plan batch", ar: "إضافة دفعة خطة إنتاج" },
        update_production_plan_current_action: {
          en: "Update production plan current action",
          ar: "تحديث الموقف الحالي لخطة الإنتاج",
        },
        update_production_plan_delivery_date: {
          en: "Update production plan delivery date",
          ar: "تحديث تاريخ تسليم خطة الإنتاج",
        },
        update_production_plan_notes: { en: "Update production plan notes", ar: "تحديث ملاحظات خطة الإنتاج" },
        update_production_plan_item_notes: {
          en: "Update production plan item notes",
          ar: "تحديث ملاحظات بنود خطة الإنتاج",
        },
        complete_production_plan_unit: {
          en: "Complete production plan unit",
          ar: "إكمال وحدة خطة الإنتاج",
        },
        cancel_production_plan_unit: { en: "Cancel production plan unit", ar: "إلغاء وحدة خطة الإنتاج" },
        complete_production_plan_material_item: {
          en: "Complete production plan material item",
          ar: "إكمال بند مادة خطة الإنتاج",
        },
        cancel_production_plan_material_item: {
          en: "Cancel production plan material item",
          ar: "إلغاء بند مادة خطة الإنتاج",
        },
        carry_over_production_plan_batch: {
          en: "Carry over production plan batch",
          ar: "ترحيل دفعة خطة الإنتاج",
        },
        cancel_production_plan_batch: { en: "Cancel production plan batch", ar: "إلغاء دفعة خطة الإنتاج" },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
