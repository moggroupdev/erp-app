import { STOCK_STATUSES, type StockStatus } from "@/lib/constants/enums/derived/stock-statuses";
import type { MaterialsCurrentQuantityRow } from "@/types/reports";

export const CURRENT_QUANTITIES_SORT_VALUES = [
  "category",
  "legacy-code",
  "code",
  "name",
  "current-desc",
  "current-asc",
  "status",
] as const;

export type CurrentQuantitiesSort = (typeof CURRENT_QUANTITIES_SORT_VALUES)[number];

export const DEFAULT_CURRENT_QUANTITIES_SORT: CurrentQuantitiesSort = "category";

export const CURRENT_QUANTITIES_SORT_LABELS: Record<CurrentQuantitiesSort, { en: string; ar: string }> = {
  category: { en: "Category", ar: "الفئة" },
  "legacy-code": { en: "Legacy code", ar: "الكود السابق" },
  code: { en: "Code", ar: "الكود" },
  name: { en: "Material name", ar: "اسم المادة" },
  "current-desc": { en: "Current quantity (high to low)", ar: "الرصيد الحالي (من الأعلى للأقل)" },
  "current-asc": { en: "Current quantity (low to high)", ar: "الرصيد الحالي (من الأقل للأعلى)" },
  status: { en: "Stock status", ar: "حالة المخزون" },
};

export function isValidCurrentQuantitiesSort(value: string | null): value is CurrentQuantitiesSort {
  return CURRENT_QUANTITIES_SORT_VALUES.includes(value as CurrentQuantitiesSort);
}

const STATUS_ORDER: Record<StockStatus, number> = {
  [STOCK_STATUSES.OUT_OF_STOCK]: 0,
  [STOCK_STATUSES.LOW_STOCK]: 1,
  [STOCK_STATUSES.IN_STOCK]: 2,
};

function compareText(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function compareCode(a: MaterialsCurrentQuantityRow, b: MaterialsCurrentQuantityRow) {
  return compareText(a.code, b.code);
}

/** Legacy material code first; materials without one follow, ordered by code. */
function compareLegacyCode(a: MaterialsCurrentQuantityRow, b: MaterialsCurrentQuantityRow) {
  const aLegacy = a.legacyCode?.trim() || "";
  const bLegacy = b.legacyCode?.trim() || "";
  if (aLegacy && bLegacy) return compareText(aLegacy, bLegacy) || compareCode(a, b);
  if (aLegacy) return -1;
  if (bLegacy) return 1;
  return compareCode(a, b);
}

function compareCategory(a: MaterialsCurrentQuantityRow, b: MaterialsCurrentQuantityRow) {
  return (
    compareText(a.mainCategoryLegacyCode ?? a.mainCategoryTitle, b.mainCategoryLegacyCode ?? b.mainCategoryTitle) ||
    compareText(a.subCategoryLegacyCode ?? a.subCategoryTitle, b.subCategoryLegacyCode ?? b.subCategoryTitle) ||
    compareLegacyCode(a, b)
  );
}

export function sortCurrentQuantities(rows: MaterialsCurrentQuantityRow[], sort: CurrentQuantitiesSort) {
  const sorted = [...rows];
  sorted.sort((a, b) => {
    switch (sort) {
      case "legacy-code":
        return compareLegacyCode(a, b);
      case "code":
        return compareCode(a, b);
      case "name":
        return compareText(a.title, b.title) || compareCode(a, b);
      case "current-desc":
        return b.currentQuantity - a.currentQuantity || compareCategory(a, b);
      case "current-asc":
        return a.currentQuantity - b.currentQuantity || compareCategory(a, b);
      case "status":
        return STATUS_ORDER[a.stockStatus] - STATUS_ORDER[b.stockStatus] || compareCategory(a, b);
      case "category":
      default:
        return compareCategory(a, b);
    }
  });
  return sorted;
}
