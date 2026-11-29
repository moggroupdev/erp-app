import type { Locale } from "@/lib/i18n/types";
import type { ProductBomStatus } from "@/lib/constants/enums/product-bom-status";
import { PRODUCT_BOM_STATUSES } from "@/lib/constants/enums/product-bom-status";
import type { ProductionBomFollowUpDimension } from "@/types/reports";

export const BOM_FOLLOW_UP_SORT_VALUES = [
  "product_title",
  "product_code",
  "bom_status",
  "category",
  "empty_first",
  "status_then_empty",
] as const;

export type BomFollowUpSort = (typeof BOM_FOLLOW_UP_SORT_VALUES)[number];

export const DEFAULT_BOM_FOLLOW_UP_SORT: BomFollowUpSort = "product_title";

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

export function getBomFollowUpSortLabel(
  sort: BomFollowUpSort,
  translate: (en: string, ar: string) => string,
) {
  switch (sort) {
    case "product_code":
      return translate("Product code", "كود المنتج");
    case "bom_status":
      return translate("BOM status, then product name", "حالة قائمة المواد ثم اسم المنتج");
    case "category":
      return translate("Category, then product name", "الفئة ثم اسم المنتج");
    case "empty_first":
      return translate("Empty BOMs first, then product name", "القوائم الفارغة أولاً ثم اسم المنتج");
    case "status_then_empty":
      return translate("Status, empty first, then product name", "الحالة ثم الفارغة ثم اسم المنتج");
    case "product_title":
    default:
      return translate("Product name", "اسم المنتج");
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

function compareProductTitle(a: ProductionBomFollowUpDimension, b: ProductionBomFollowUpDimension, locale: Locale) {
  const byTitle = compareText(a.productTitle, b.productTitle, locale);
  if (byTitle !== 0) return byTitle;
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
      case "product_code": {
        const byCode = compareText(a.productCode, b.productCode, locale);
        if (byCode !== 0) return byCode;
        return compareDimensionTieBreak(a, b, locale);
      }
      case "bom_status": {
        const byStatus = STATUS_RANK[a.bomStatus] - STATUS_RANK[b.bomStatus];
        if (byStatus !== 0) return byStatus;
        return compareProductTitle(a, b, locale);
      }
      case "category": {
        const byMain = compareText(a.mainCategoryTitle, b.mainCategoryTitle, locale);
        if (byMain !== 0) return byMain;
        const bySub = compareText(a.subCategoryTitle, b.subCategoryTitle, locale);
        if (bySub !== 0) return bySub;
        return compareProductTitle(a, b, locale);
      }
      case "empty_first": {
        const byEmpty = Number(isEmptyBom(b)) - Number(isEmptyBom(a));
        if (byEmpty !== 0) return byEmpty;
        return compareProductTitle(a, b, locale);
      }
      case "status_then_empty": {
        const byStatus = STATUS_RANK[a.bomStatus] - STATUS_RANK[b.bomStatus];
        if (byStatus !== 0) return byStatus;
        const byEmpty = Number(isEmptyBom(b)) - Number(isEmptyBom(a));
        if (byEmpty !== 0) return byEmpty;
        return compareProductTitle(a, b, locale);
      }
      case "product_title":
      default:
        return compareProductTitle(a, b, locale);
    }
  });

  return sorted;
}
