import type { Locale } from "@/lib/i18n/types";
import type { ProductBomStatus } from "@/lib/constants/enums/product-bom-status";
import { PRODUCT_BOM_STATUSES } from "@/lib/constants/enums/product-bom-status";
import type { ProductionBomFollowUpDimension } from "@/types/reports";

export const BOM_FOLLOW_UP_SORT_VALUES = [
  "product_title",
  "product_title_desc",
  "bom_status",
  "bom_status_desc",
  "category",
  "category_desc",
  "empty_first",
  "empty_first_desc",
] as const;

export type BomFollowUpSort = (typeof BOM_FOLLOW_UP_SORT_VALUES)[number];

export const DEFAULT_BOM_FOLLOW_UP_SORT: BomFollowUpSort = "bom_status_desc";

const STATUS_RANK: Record<ProductBomStatus, number> = {
  [PRODUCT_BOM_STATUSES.DRAFT]: 0,
  [PRODUCT_BOM_STATUSES.IN_REVIEW]: 1,
  [PRODUCT_BOM_STATUSES.READY]: 2,
};

export function isValidBomFollowUpSort(value: string | null | undefined): value is BomFollowUpSort {
  return Boolean(value && (BOM_FOLLOW_UP_SORT_VALUES as readonly string[]).includes(value));
}

export function parseBomFollowUpSort(value: string | null | undefined): BomFollowUpSort {
  return isValidBomFollowUpSort(value) ? value : DEFAULT_BOM_FOLLOW_UP_SORT;
}

function withReverseLabel(label: string, reverse: boolean, translate: (en: string, ar: string) => string) {
  if (!reverse) return label;
  return `${label} (${translate("reverse", "عكسي")})`;
}

export function getBomFollowUpSortLabel(
  sort: BomFollowUpSort,
  translate: (en: string, ar: string) => string,
) {
  switch (sort) {
    case "product_title":
      return translate("Product name", "اسم المنتج");
    case "product_title_desc":
      return withReverseLabel(translate("Product name", "اسم المنتج"), true, translate);
    case "bom_status":
      return translate("BOM status, then product name", "حالة قائمة المواد ثم اسم المنتج");
    case "bom_status_desc":
      return withReverseLabel(
        translate("BOM status, then product name", "حالة قائمة المواد ثم اسم المنتج"),
        true,
        translate,
      );
    case "category":
      return translate("Category, then product name", "الفئة ثم اسم المنتج");
    case "category_desc":
      return withReverseLabel(translate("Category, then product name", "الفئة ثم اسم المنتج"), true, translate);
    case "empty_first":
      return translate("Empty BOMs first, then product name", "القوائم الفارغة أولاً ثم اسم المنتج");
    case "empty_first_desc":
      return withReverseLabel(
        translate("Empty BOMs first, then product name", "القوائم الفارغة أولاً ثم اسم المنتج"),
        true,
        translate,
      );
  }
}

export const BOM_FOLLOW_UP_SORT_OPTIONS = BOM_FOLLOW_UP_SORT_VALUES.map((value) => ({
  value,
  getLabel: (translate: (en: string, ar: string) => string) => getBomFollowUpSortLabel(value, translate),
}));

function compareText(a: string, b: string, locale: Locale) {
  return a.localeCompare(b, locale === "ar" ? "ar" : "en", { sensitivity: "base", numeric: true });
}

function compareHeight(a: ProductionBomFollowUpDimension, b: ProductionBomFollowUpDimension) {
  return Number(a.height) - Number(b.height);
}

function compareDimensionTieBreak(a: ProductionBomFollowUpDimension, b: ProductionBomFollowUpDimension, locale: Locale) {
  const byHeight = compareHeight(a, b);
  if (byHeight !== 0) return byHeight;
  return compareText(a.dimensionId, b.dimensionId, locale);
}

function compareProductTitle(
  a: ProductionBomFollowUpDimension,
  b: ProductionBomFollowUpDimension,
  locale: Locale,
  reverse = false,
) {
  const byTitle = compareText(a.productTitle, b.productTitle, locale);
  if (byTitle !== 0) return reverse ? -byTitle : byTitle;
  return compareDimensionTieBreak(a, b, locale);
}

function isEmptyBom(row: ProductionBomFollowUpDimension) {
  return row.activeLineCount === 0;
}

export function sortBomFollowUpDimensions(
  rows: ProductionBomFollowUpDimension[],
  sort: BomFollowUpSort,
  locale: Locale,
) {
  const sorted = [...rows];

  sorted.sort((a, b) => {
    switch (sort) {
      case "product_title":
        return compareProductTitle(a, b, locale);
      case "product_title_desc":
        return compareProductTitle(a, b, locale, true);
      case "bom_status":
      case "bom_status_desc": {
        const byStatus = STATUS_RANK[a.bomStatus] - STATUS_RANK[b.bomStatus];
        if (byStatus !== 0) return sort === "bom_status_desc" ? -byStatus : byStatus;
        return compareProductTitle(a, b, locale);
      }
      case "category":
      case "category_desc": {
        const byMain = compareText(a.mainCategoryTitle, b.mainCategoryTitle, locale);
        if (byMain !== 0) return sort === "category_desc" ? -byMain : byMain;
        const bySub = compareText(a.subCategoryTitle, b.subCategoryTitle, locale);
        if (bySub !== 0) return sort === "category_desc" ? -bySub : bySub;
        return compareProductTitle(a, b, locale);
      }
      case "empty_first":
      case "empty_first_desc": {
        const emptyFirst = Number(isEmptyBom(b)) - Number(isEmptyBom(a));
        if (emptyFirst !== 0) return sort === "empty_first_desc" ? -emptyFirst : emptyFirst;
        return compareProductTitle(a, b, locale);
      }
    }
  });

  return sorted;
}
