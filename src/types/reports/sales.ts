export type SalesContractsSummaryOrigin = "offer" | "preview" | "inquiry_only" | "legacy";

export type SalesContractsSummaryOverview = {
  contractCount: number;
  totalAmount: number;
  pricedCount: number;
  unpricedCount: number;
  openCount: number;
  notStartedCount: number;
  notStartedAmount: number;
  inProgressCount: number;
  inProgressAmount: number;
  completedCount: number;
  completedAmount: number;
  cancelledCount: number;
  cancelledAmount: number;
  legacyCount: number;
  erpNativeCount: number;
};

export type SalesContractsSummaryByMonth = {
  month: string;
  contractCount: number;
  totalAmount: number;
};

export type SalesContractsSummaryByOrigin = {
  origin: SalesContractsSummaryOrigin;
  contractCount: number;
  totalAmount: number;
  unpricedCount: number;
};

export type SalesContractsSummaryTopCustomer = {
  customerId: string;
  customerName: string;
  contractCount: number;
  totalAmount: number;
  unpricedCount: number;
};

export type SalesContractsSummary = {
  overview: SalesContractsSummaryOverview;
  byMonth: SalesContractsSummaryByMonth[];
  byOrigin: SalesContractsSummaryByOrigin[];
  topCustomers: SalesContractsSummaryTopCustomer[];
};
