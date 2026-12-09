import {
  resolveSalesContractsSummarySort,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import type { SalesItemSalesByMainCategory, SalesItemSalesBySubCategory } from "@/types/reports";

function compareMain(a: SalesItemSalesByMainCategory, b: SalesItemSalesByMainCategory, sort: SalesContractsSummarySort) {
  switch (sort) {
    case "amount":
      return b.totalAmount - a.totalAmount;
    case "contracts":
      return b.productCount - a.productCount;
    case "quantity":
    default:
      return b.totalQuantity - a.totalQuantity;
  }
}

function compareSub(a: SalesItemSalesBySubCategory, b: SalesItemSalesBySubCategory, sort: SalesContractsSummarySort) {
  switch (sort) {
    case "amount":
      return b.totalAmount - a.totalAmount;
    case "contracts":
      return b.productCount - a.productCount;
    case "quantity":
    default:
      return b.totalQuantity - a.totalQuantity;
  }
}

export function sortItemSalesMainCategories(data: SalesItemSalesByMainCategory[], sort: SalesContractsSummarySort) {
  return [...data].sort((a, b) => compareMain(a, b, sort));
}

export function sortItemSalesSubCategories(data: SalesItemSalesBySubCategory[], sort: SalesContractsSummarySort) {
  return [...data].sort((a, b) => compareSub(a, b, sort));
}

export function buildItemSalesCategoryGroups(
  categories: SalesItemSalesByMainCategory[],
  subCategories: SalesItemSalesBySubCategory[],
  sort: SalesContractsSummarySort,
) {
  const rankingSort = resolveSalesContractsSummarySort(sort);
  const sortedMains = sortItemSalesMainCategories(categories, rankingSort);
  const byMainId = new Map<string, SalesItemSalesBySubCategory[]>();

  for (const sub of subCategories) {
    const list = byMainId.get(sub.mainCategoryId) ?? [];
    list.push(sub);
    byMainId.set(sub.mainCategoryId, list);
  }

  return sortedMains.map((main) => ({
    main,
    subs: sortItemSalesSubCategories(byMainId.get(main.mainCategoryId) ?? [], rankingSort),
  }));
}
