import type { SalesItemSalesByMainCategory, SalesItemSalesBySubCategory } from "@/types/reports";

export type ItemSalesCategoriesSort =
  | "amount-desc"
  | "amount-asc"
  | "quantity-desc"
  | "quantity-asc"
  | "products-desc"
  | "products-asc"
  | "name-asc"
  | "name-desc";

export const ITEM_SALES_CATEGORIES_SORT_DEFAULT: ItemSalesCategoriesSort = "amount-desc";

type Translate = (en: string, ar: string) => string;

const CATEGORIES_SORT_LABELS: Record<ItemSalesCategoriesSort, { en: string; ar: string }> = {
  "amount-desc": { en: "Amount (high to low)", ar: "المبلغ (من الأعلى للأقل)" },
  "amount-asc": { en: "Amount (low to high)", ar: "المبلغ (من الأقل للأعلى)" },
  "quantity-desc": { en: "Quantity (high to low)", ar: "الكمية (من الأعلى للأقل)" },
  "quantity-asc": { en: "Quantity (low to high)", ar: "الكمية (من الأقل للأعلى)" },
  "products-desc": { en: "Products (high to low)", ar: "المنتجات (من الأعلى للأقل)" },
  "products-asc": { en: "Products (low to high)", ar: "المنتجات (من الأقل للأعلى)" },
  "name-asc": { en: "Name (A-Z)", ar: "الاسم (أ-ي)" },
  "name-desc": { en: "Name (Z-A)", ar: "الاسم (ي-أ)" },
};

export function getItemSalesCategoriesSortLabel(sort: ItemSalesCategoriesSort, translate: Translate) {
  const label = CATEGORIES_SORT_LABELS[sort];
  return translate(label.en, label.ar);
}

export function isValidItemSalesCategoriesSort(value: string | null | undefined): value is ItemSalesCategoriesSort {
  return value != null && value in CATEGORIES_SORT_LABELS;
}

export function resolveItemSalesCategoriesSort(value: string | null | undefined): ItemSalesCategoriesSort {
  return isValidItemSalesCategoriesSort(value) ? value : ITEM_SALES_CATEGORIES_SORT_DEFAULT;
}

function compareMain(a: SalesItemSalesByMainCategory, b: SalesItemSalesByMainCategory, sort: ItemSalesCategoriesSort) {
  switch (sort) {
    case "amount-desc":
      return b.totalAmount - a.totalAmount;
    case "amount-asc":
      return a.totalAmount - b.totalAmount;
    case "quantity-desc":
      return b.totalQuantity - a.totalQuantity;
    case "quantity-asc":
      return a.totalQuantity - b.totalQuantity;
    case "products-desc":
      return b.productCount - a.productCount;
    case "products-asc":
      return a.productCount - b.productCount;
    case "name-asc":
      return a.mainCategoryTitle.localeCompare(b.mainCategoryTitle);
    case "name-desc":
      return b.mainCategoryTitle.localeCompare(a.mainCategoryTitle);
    default:
      return 0;
  }
}

function compareSub(a: SalesItemSalesBySubCategory, b: SalesItemSalesBySubCategory, sort: ItemSalesCategoriesSort) {
  switch (sort) {
    case "amount-desc":
      return b.totalAmount - a.totalAmount;
    case "amount-asc":
      return a.totalAmount - b.totalAmount;
    case "quantity-desc":
      return b.totalQuantity - a.totalQuantity;
    case "quantity-asc":
      return a.totalQuantity - b.totalQuantity;
    case "products-desc":
      return b.productCount - a.productCount;
    case "products-asc":
      return a.productCount - b.productCount;
    case "name-asc":
      return a.subCategoryTitle.localeCompare(b.subCategoryTitle);
    case "name-desc":
      return b.subCategoryTitle.localeCompare(a.subCategoryTitle);
    default:
      return 0;
  }
}

export function sortItemSalesMainCategories(data: SalesItemSalesByMainCategory[], sort: ItemSalesCategoriesSort) {
  return [...data].sort((a, b) => compareMain(a, b, sort));
}

export function sortItemSalesSubCategories(data: SalesItemSalesBySubCategory[], sort: ItemSalesCategoriesSort) {
  return [...data].sort((a, b) => compareSub(a, b, sort));
}

export function buildItemSalesCategoryGroups(
  categories: SalesItemSalesByMainCategory[],
  subCategories: SalesItemSalesBySubCategory[],
  sort: ItemSalesCategoriesSort,
) {
  const sortedMains = sortItemSalesMainCategories(categories, sort);
  const byMainId = new Map<string, SalesItemSalesBySubCategory[]>();

  for (const sub of subCategories) {
    const list = byMainId.get(sub.mainCategoryId) ?? [];
    list.push(sub);
    byMainId.set(sub.mainCategoryId, list);
  }

  return sortedMains.map((main) => ({
    main,
    subs: sortItemSalesSubCategories(byMainId.get(main.mainCategoryId) ?? [], sort),
  }));
}
