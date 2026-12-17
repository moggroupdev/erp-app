import type { PermissionDomainDefinition } from "../types";

export const PRODUCTS_DOMAIN = {
  domain: "products",
  label: { en: "Product Catalog", ar: "كتالوج المنتجات" },
  resources: [
    {
      key: "products",
      label: { en: "Products", ar: "المنتجات" },
      permissions: {
        read_products: { en: "View products", ar: "عرض المنتجات" },
        add_product: { en: "Add product", ar: "إضافة منتج" },
        update_product: { en: "Update product", ar: "تحديث منتج" },
        print_products_list: { en: "Print products list", ar: "طباعة قائمة المنتجات" },
      },
    },
    {
      key: "product_dimensions",
      label: { en: "Product dimensions", ar: "مقاسات المنتجات" },
      permissions: {
        add_product_dimension: { en: "Add product dimension", ar: "إضافة مقاس منتج" },
        update_product_dimension: { en: "Update product dimension", ar: "تحديث مقاس منتج" },
        delete_product_dimension: { en: "Delete product dimension", ar: "حذف مقاس منتج" },
      },
    },
    {
      key: "product_dimension_drawings",
      label: { en: "Product dimension drawings", ar: "رسومات مقاسات المنتجات" },
      permissions: {
        read_product_dimension_drawings: {
          en: "View product dimension drawings",
          ar: "عرض رسومات مقاسات المنتجات",
        },
        add_product_dimension_drawing: {
          en: "Add product dimension drawing",
          ar: "إضافة رسم لمقاس منتج",
        },
        update_product_dimension_drawing: {
          en: "Update product dimension drawing",
          ar: "تحديث رسم مقاس منتج",
        },
        delete_product_dimension_drawing: {
          en: "Delete product dimension drawing",
          ar: "حذف رسم مقاس منتج",
        },
      },
    },
    {
      key: "product_categories",
      label: { en: "Product categories", ar: "فئات المنتجات" },
      permissions: {
        add_product_category: { en: "Add product category", ar: "إضافة فئة منتج" },
        update_product_category: { en: "Update product category", ar: "تحديث فئة منتج" },
      },
    },
    {
      key: "pricing",
      label: { en: "Pricing", ar: "التسعير" },
      permissions: {
        read_product_pricing_factor: { en: "View product pricing factor", ar: "عرض معامل تسعير المنتج" },
        set_product_pricing_factor: { en: "Set product pricing factor", ar: "تعيين معامل تسعير المنتج" },
      },
    },
    {
      key: "product_units",
      label: { en: "Product units", ar: "المعدّات" },
      permissions: {
        read_product_units: { en: "View product units", ar: "عرض المعدّات" },
        print_product_units_list: { en: "Print product units list", ar: "طباعة قائمة المعدّات" },
      },
    },
    {
      key: "product_boms",
      label: { en: "Product BOMs", ar: "قوائم مواد المنتجات" },
      permissions: {
        read_product_boms: { en: "View product BOMs", ar: "عرض قوائم مواد المنتجات" },
        add_product_bom: { en: "Add product BOM", ar: "إضافة قائمة مواد منتج" },
        update_product_bom: { en: "Update product BOM", ar: "تحديث قائمة مواد منتج" },
        set_product_bom_status: { en: "Set product BOM status", ar: "تعيين حالة قائمة مواد منتج" },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
