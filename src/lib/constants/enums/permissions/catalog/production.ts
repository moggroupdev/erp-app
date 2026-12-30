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
        update_production_plan_items: { en: "Update production plan items", ar: "تحديث بنود خطة الإنتاج" },
        carry_over_production_plan_batch: {
          en: "Carry over production plan batch",
          ar: "ترحيل دفعة خطة الإنتاج",
        },
        cancel_production_plan_batch: { en: "Cancel production plan batch", ar: "إلغاء دفعة خطة الإنتاج" },
        clear_product_unit_production_finished_at: {
          en: "Clear product unit production finished date",
          ar: "مسح تاريخ انتهاء إنتاج وحدة المنتج",
        },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
