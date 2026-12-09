export const SALES_CONTRACTS_SUMMARY_SORT_VALUES = ["quantity", "amount", "contracts"] as const;

export type SalesContractsSummarySort = (typeof SALES_CONTRACTS_SUMMARY_SORT_VALUES)[number];

export const SALES_CONTRACTS_SUMMARY_SORTS = {
  QUANTITY: "quantity",
  AMOUNT: "amount",
  CONTRACTS: "contracts",
} as const satisfies Record<string, SalesContractsSummarySort>;

export const SALES_CONTRACTS_SUMMARY_SORT_DEFAULT = SALES_CONTRACTS_SUMMARY_SORTS.QUANTITY;

export function isSalesContractsSummarySort(value: string | null | undefined): value is SalesContractsSummarySort {
  return SALES_CONTRACTS_SUMMARY_SORT_VALUES.includes(value as SalesContractsSummarySort);
}

export function resolveSalesContractsSummarySort(value: string | null | undefined): SalesContractsSummarySort {
  return isSalesContractsSummarySort(value) ? value : SALES_CONTRACTS_SUMMARY_SORT_DEFAULT;
}

export function getSalesContractsSummarySortLabel(
  sort: SalesContractsSummarySort,
  translate: (en: string, ar: string) => string,
) {
  switch (sort) {
    case "amount":
      return translate("Amount (high to low)", "المبلغ (من الأعلى للأقل)");
    case "contracts":
      return translate("Contract reviews (high to low)", "مراجعات العقود (من الأعلى للأقل)");
    case "quantity":
    default:
      return translate("Quantity (high to low)", "الكمية (من الأعلى للأقل)");
  }
}
