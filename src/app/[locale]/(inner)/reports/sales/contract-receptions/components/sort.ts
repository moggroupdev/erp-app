import type { Locale } from "@/lib/i18n/config";
import type { SalesContractReceptionRow } from "@/types/reports";

export const CONTRACT_RECEPTIONS_SORT_VALUES = [
  "review-number-asc",
  "review-number-desc",
  "created-at-asc",
  "created-at-desc",
  "customer-asc",
  "customer-desc",
  "work-order-asc",
  "work-order-desc",
  "started-at-asc",
  "started-at-desc",
  "delivery-time-asc",
  "delivery-time-desc",
] as const;

export type ContractReceptionsSort = (typeof CONTRACT_RECEPTIONS_SORT_VALUES)[number];

export const CONTRACT_RECEPTIONS_SORT_DEFAULT: ContractReceptionsSort = "review-number-asc";

export function isContractReceptionsSort(value: string | null | undefined): value is ContractReceptionsSort {
  return Boolean(value && (CONTRACT_RECEPTIONS_SORT_VALUES as readonly string[]).includes(value));
}

export function parseContractReceptionsSort(value: string | null | undefined): ContractReceptionsSort {
  return isContractReceptionsSort(value) ? value : CONTRACT_RECEPTIONS_SORT_DEFAULT;
}

export function getContractReceptionsSortLabel(
  sort: ContractReceptionsSort,
  translate: (en: string, ar: string) => string,
) {
  switch (sort) {
    case "created-at-asc":
      return translate("Contract review date (oldest)", "تاريخ مراجعة العقد (الأقدم)");
    case "created-at-desc":
      return translate("Contract review date (newest)", "تاريخ مراجعة العقد (الأحدث)");
    case "review-number-desc":
      return translate("Review number (high to low)", "رقم المراجعة (من الأكبر للأصغر)");
    case "customer-asc":
      return translate("Customer (A to Z)", "العميل (أ إلى ي)");
    case "customer-desc":
      return translate("Customer (Z to A)", "العميل (ي إلى أ)");
    case "work-order-asc":
      return translate("Work order number (low to high)", "رقم أمر الشغل (من الأصغر للأكبر)");
    case "work-order-desc":
      return translate("Work order number (high to low)", "رقم أمر الشغل (من الأكبر للأصغر)");
    case "started-at-asc":
      return translate("Work order date (oldest)", "تاريخ أمر الشغل (الأقدم)");
    case "started-at-desc":
      return translate("Work order date (newest)", "تاريخ أمر الشغل (الأحدث)");
    case "delivery-time-asc":
      return translate("Planned delivery (oldest)", "تاريخ التسليم المخطط (الأقدم)");
    case "delivery-time-desc":
      return translate("Planned delivery (newest)", "تاريخ التسليم المخطط (الأحدث)");
    case "review-number-asc":
    default:
      return translate("Review number (low to high)", "رقم المراجعة (من الأصغر للأكبر)");
  }
}

function compareText(a: string, b: string, locale: Locale) {
  return a.localeCompare(b, locale === "ar" ? "ar" : "en", { sensitivity: "base", numeric: true });
}

function compareNullableText(a: string | null, b: string | null, locale: Locale, direction: "asc" | "desc") {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  const diff = compareText(a, b, locale);
  return direction === "asc" ? diff : -diff;
}

function compareNullableDates(a: string | null, b: string | null, direction: "asc" | "desc") {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  const diff = new Date(a).getTime() - new Date(b).getTime();
  return direction === "asc" ? diff : -diff;
}

function compareReviewNumber(a: SalesContractReceptionRow, b: SalesContractReceptionRow, locale: Locale) {
  return compareText(a.reviewNumber, b.reviewNumber, locale);
}

export function sortContractReceptions(
  rows: SalesContractReceptionRow[],
  sort: ContractReceptionsSort,
  locale: Locale,
) {
  const sorted = [...rows];

  sorted.sort((a, b) => {
    switch (sort) {
      case "created-at-desc": {
        const byDate = compareNullableDates(a.createdAt, b.createdAt, "desc");
        return byDate !== 0 ? byDate : compareReviewNumber(a, b, locale);
      }
      case "created-at-asc": {
        const byDate = compareNullableDates(a.createdAt, b.createdAt, "asc");
        return byDate !== 0 ? byDate : compareReviewNumber(a, b, locale);
      }
      case "review-number-desc":
        return compareReviewNumber(b, a, locale);
      case "customer-asc": {
        const byCustomer = compareText(a.customerName, b.customerName, locale);
        return byCustomer !== 0 ? byCustomer : compareReviewNumber(a, b, locale);
      }
      case "customer-desc": {
        const byCustomer = compareText(b.customerName, a.customerName, locale);
        return byCustomer !== 0 ? byCustomer : compareReviewNumber(a, b, locale);
      }
      case "work-order-asc": {
        const byWorkOrder = compareNullableText(a.workOrderNumber, b.workOrderNumber, locale, "asc");
        return byWorkOrder !== 0 ? byWorkOrder : compareReviewNumber(a, b, locale);
      }
      case "work-order-desc": {
        const byWorkOrder = compareNullableText(a.workOrderNumber, b.workOrderNumber, locale, "desc");
        return byWorkOrder !== 0 ? byWorkOrder : compareReviewNumber(a, b, locale);
      }
      case "started-at-asc": {
        const byDate = compareNullableDates(a.startedAt, b.startedAt, "asc");
        return byDate !== 0 ? byDate : compareReviewNumber(a, b, locale);
      }
      case "started-at-desc": {
        const byDate = compareNullableDates(a.startedAt, b.startedAt, "desc");
        return byDate !== 0 ? byDate : compareReviewNumber(a, b, locale);
      }
      case "delivery-time-asc": {
        const byDate = compareNullableDates(a.deliveryTime, b.deliveryTime, "asc");
        return byDate !== 0 ? byDate : compareReviewNumber(a, b, locale);
      }
      case "delivery-time-desc": {
        const byDate = compareNullableDates(a.deliveryTime, b.deliveryTime, "desc");
        return byDate !== 0 ? byDate : compareReviewNumber(a, b, locale);
      }
      case "review-number-asc":
      default:
        return compareReviewNumber(a, b, locale);
    }
  });

  return sorted;
}
