import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { AveragePriceGapCause } from "@/lib/constants/enums/derived/average-price-gap-causes";
import type { PriceOutlierCause } from "@/lib/constants/enums/derived/price-outlier-causes";
import type { MaterialUnitConversionSummary } from "@/types/material";

// ================ Spending Summary ================

export type PurchasingMaterialsOverview = {
  totalSpend: number;
  totalOrders: number;
  avgOrderValue: number;
  completedCount: number;
  completedAmount: number;
  openCount: number;
  openAmount: number;
  cancelledCount: number;
  cancelledAmount: number;
};

export type PurchasingMaterialsByPeriod = {
  period: string;
  totalSpend: number;
  orderCount: number;
  avgOrderValue: number;
};

export type PurchasingMaterialsBySupplier = {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  totalSpend: number;
  orderCount: number;
  avgOrderValue: number;
};

export type PurchasingMaterialsByMaterial = {
  materialCode: string;
  materialTitle: string;
  unitOfMeasurement: MaterialUnit;
  unitConversions?: MaterialUnitConversionSummary[];
  totalSpend: number;
  totalQuantity: number;
  avgUnitPrice: number;
};

export type PurchasingMaterialsByMainCategory = {
  mainCategoryId: string;
  mainCategoryTitle: string;
  materialCount: number;
  totalQuantity: number;
  totalSpend: number;
};

export type PurchasingMaterialsBySubCategory = {
  subCategoryId: string;
  subCategoryTitle: string;
  materialCount: number;
  totalQuantity: number;
  totalSpend: number;
};

export type PurchasingMaterialsSupplierBySubCategory = PurchasingMaterialsBySubCategory & {
  mainCategoryId: string;
  mainCategoryTitle: string;
};

export type PurchasingMaterialsTopOrder = {
  orderId: string;
  orderCode: string;
  invoiceNumbers: string[];
  supplierId: string;
  supplierName: string;
  invoiceTotalPurchases: number;
  createdAt: string;
  completedAt: string | null;
};

export type PurchasingMaterialsSpendingSummary = {
  overview: PurchasingMaterialsOverview;
  byPeriod: PurchasingMaterialsByPeriod[];
  bySupplier: PurchasingMaterialsBySupplier[];
  byMaterial: PurchasingMaterialsByMaterial[];
  byMainCategory: PurchasingMaterialsByMainCategory[];
  topOrders: PurchasingMaterialsTopOrder[];
};

// ================ Price History ================

export type PurchasingMaterialsPriceHistoryEntry = {
  orderId: string;
  orderCode: string;
  orderDate: string;
  supplierId: string;
  supplierName: string;
  invoiceNumbers: string[];
  unitPrice: number;
  quantityOrdered: number;
};

export type PurchasingMaterialsPriceHistorySummary = {
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  changePercentage: number;
};

export type PurchasingMaterialsPriceHistory = {
  material: {
    code: string;
    title: string;
    unitOfMeasurement: MaterialUnit;
    unitConversions: MaterialUnitConversionSummary[];
  };
  entries: PurchasingMaterialsPriceHistoryEntry[];
  summary: PurchasingMaterialsPriceHistorySummary;
};

// ================ Category Stats ================

export type PurchasingMaterialsCategoryStatsOverview = Pick<
  PurchasingMaterialsOverview,
  "totalSpend" | "totalOrders" | "avgOrderValue"
>;

export type PurchasingMaterialsCategoryOrder = {
  orderId: string;
  orderCode: string;
  invoiceNumbers: string[];
  invoiceIssuedAt: string | null;
  supplierId: string;
  supplierName: string;
  invoiceTotalPurchases: number;
  createdAt: string;
  completedAt: string | null;
  inventoryTransactionLegacyNumbers: string[];
};

export type PurchasingMaterialsCategoryStats = {
  category: {
    id: string;
    title: string;
  };
  overview: PurchasingMaterialsCategoryStatsOverview;
  subCategories: PurchasingMaterialsBySubCategory[];
  suppliers: PurchasingMaterialsBySupplier[];
  orders: PurchasingMaterialsCategoryOrder[];
  materials: PurchasingMaterialsByMaterial[];
};

// ================ Subcategory Stats ================

export type PurchasingMaterialsSubCategoryStats = {
  subCategory: {
    id: string;
    title: string;
    mainCategoryId: string;
    mainCategoryTitle: string;
  };
  overview: PurchasingMaterialsCategoryStatsOverview;
  suppliers: PurchasingMaterialsBySupplier[];
  orders: PurchasingMaterialsCategoryOrder[];
  materials: PurchasingMaterialsByMaterial[];
};

// ================ Supplier Stats ================

export type PurchasingMaterialsSupplierOrder = {
  orderId: string;
  orderCode: string;
  invoiceNumbers: string[];
  invoiceIssuedAt: string | null;
  invoiceTotalPurchases: number;
  createdAt: string;
  completedAt: string | null;
  inventoryTransactionLegacyNumbers: string[];
};

export type PurchasingMaterialsSupplierStats = {
  supplier: {
    id: string;
    code: string;
    name: string;
  };
  overview: PurchasingMaterialsCategoryStatsOverview;
  byPeriod: PurchasingMaterialsByPeriod[];
  categories: PurchasingMaterialsByMainCategory[];
  subCategories: PurchasingMaterialsSupplierBySubCategory[];
  orders: PurchasingMaterialsSupplierOrder[];
  materials: PurchasingMaterialsByMaterial[];
};

// ================ Supplier Comparison ================

export type PurchasingMaterialsSupplierComparisonSide = {
  id: string;
  code: string;
  name: string;
  totalSpend: number;
  orderCount: number;
  materialCount: number;
};

export type PurchasingMaterialsSupplierComparisonItemSide = {
  quantity: number;
  avgUnitPrice: number;
  lastUnitPrice: number | null;
  lastPurchasedAt: string | null;
  orderCount: number;
};

export type PurchasingMaterialsSupplierComparisonMutualItem = {
  materialCode: string;
  materialTitle: string;
  unitOfMeasurement: MaterialUnit;
  unitConversions: MaterialUnitConversionSummary[];
  a: PurchasingMaterialsSupplierComparisonItemSide;
  b: PurchasingMaterialsSupplierComparisonItemSide;
  cheaper: "a" | "b" | "equal";
  priceGapPercent: number;
  /** Signed unit-price difference (A − B) in the material base unit. Set client-side from price basis. */
  priceDifference?: number;
  /** Potential savings if choosing supplier A (only when A is cheaper). Set client-side from price basis. */
  potentialSavingsA?: number;
  /** Potential savings if choosing supplier B (only when B is cheaper). Set client-side from price basis. */
  potentialSavingsB?: number;
  /** Combined potential savings (A + B directions). */
  potentialSavings: number;
};

export type PurchasingMaterialsSupplierComparison = {
  suppliers: {
    a: PurchasingMaterialsSupplierComparisonSide;
    b: PurchasingMaterialsSupplierComparisonSide;
  };
  counts: {
    mutual: number;
    onlyA: number;
    onlyB: number;
  };
  totalPotentialSavings: number;
  mutualItems: PurchasingMaterialsSupplierComparisonMutualItem[];
};

// ================ Total Amount Mismatches ================

export type PurchasingMaterialsTotalAmountMismatchOverview = {
  mismatchCount: number;
  totalCalculatedAmount: number;
  totalInvoicePurchases: number;
  totalDifference: number;
  missingInvoiceTotalCount: number;
  missingInvoiceTotalCalculatedAmount: number;
};

export type PurchasingMaterialsTotalAmountMismatchOrder = {
  orderId: string;
  orderCode: string;
  invoiceNumbers: string[];
  supplierId: string;
  supplierName: string;
  calculatedTotalAmount: number;
  invoiceTotalPurchases: number;
  difference: number;
  createdAt: string;
  completedAt: string | null;
};

export type PurchasingMaterialsCompletedWithoutInvoiceTotalOrder = {
  orderId: string;
  orderCode: string;
  invoiceNumbers: string[];
  supplierId: string;
  supplierName: string;
  calculatedTotalAmount: number;
  createdAt: string;
  completedAt: string;
};

export type PurchasingMaterialsTotalAmountMismatches = {
  overview: PurchasingMaterialsTotalAmountMismatchOverview;
  orders: PurchasingMaterialsTotalAmountMismatchOrder[];
  completedWithoutInvoiceTotal: PurchasingMaterialsCompletedWithoutInvoiceTotalOrder[];
};

// ================ Requisition History ================

export type PurchasingMaterialsRequisitionHistoryStatus = "rejected" | "approved" | "pending";

export type PurchasingMaterialsRequisitionHistoryEntry = {
  requisitionItemId: string;
  requisitionId: string;
  requisitionCode: string;
  createdAt: string;
  forStock: boolean;
  productionSubDepartment: string | null;
  managerId: string | null;
  managerName: string | null;
  createdById: string;
  createdByName: string;
  unitOfMeasurementSelected: MaterialUnit;
  quantityRequested: number;
  quantityRequestedInBase: number | null;
  status: PurchasingMaterialsRequisitionHistoryStatus;
  isPreGoLive: boolean;
  notes: string | null;
};

export type PurchasingMaterialsRequisitionHistorySummary = {
  requisitionCount: number;
  totalQuantity: number;
  approvedQuantity: number;
  pendingQuantity: number;
  rejectedQuantity: number;
  preGoLiveQuantity: number;
  missingConversionCount: number;
};

export type PurchasingMaterialsRequisitionHistory = {
  material: {
    code: string;
    title: string;
    unitOfMeasurement: MaterialUnit;
    unitConversions: MaterialUnitConversionSummary[];
  };
  entries: PurchasingMaterialsRequisitionHistoryEntry[];
  summary: PurchasingMaterialsRequisitionHistorySummary;
};

// ================ Requisition Follow-up ================

export type PurchasingMaterialsRequisitionFollowUpItem = {
  requisitionItemId: string;
  requisitionId: string;
  requisitionCode: string;
  materialCode: string;
  materialTitle: string;
  unitOfMeasurementSelected: MaterialUnit;
  quantityRequested: number;
  quantityOrdered: number;
  quantityReceived: number;
  lastPurchasePrice: number | null;
  requestedValue: number | null;
  orderedValue: number | null;
  receivedValue: number | null;
  notes: string | null;
};

export type PurchasingMaterialsRequisitionFollowUpTotals = {
  requestedValue: number;
  orderedValue: number;
  receivedValue: number;
};

export type PurchasingMaterialsRequisitionFollowUp = {
  forStock: boolean;
  productionSubDepartment: string | null;
  items: PurchasingMaterialsRequisitionFollowUpItem[];
  totals: PurchasingMaterialsRequisitionFollowUpTotals;
  missingPriceCount: number;
};

// ================ Price Outliers ================

export type PurchasingMaterialsPriceOutlierCauseCounts = Record<PriceOutlierCause, number>;

export type PurchasingMaterialsPriceOutlierSummary = {
  flaggedCount: number;
  materialsAffected: number;
  byCause: PurchasingMaterialsPriceOutlierCauseCounts;
};

export type PurchasingMaterialsPriceOutlierRow = {
  itemId: string;
  materialCode: string;
  materialTitle: string;
  orderId: string;
  orderCode: string;
  orderDate: string;
  supplierId: string;
  supplierName: string;
  invoiceNumbers: string[];
  inventoryTransactionLegacyNumbers: string[];
  enteredUnit: MaterialUnit;
  enteredUnitPrice: number;
  referenceMedian: number | null;
  ratio: number | null;
  cause: PriceOutlierCause;
};

export type PurchasingMaterialsPriceOutliers = {
  summary: PurchasingMaterialsPriceOutlierSummary;
  rows: PurchasingMaterialsPriceOutlierRow[];
};

// ================ Average Price Gaps ================

export type PurchasingMaterialsAveragePriceGapCauseCounts = Record<AveragePriceGapCause, number>;

export type PurchasingMaterialsAveragePriceGapSummary = {
  flaggedCount: number;
  aboveCount: number;
  belowCount: number;
  byCause: PurchasingMaterialsAveragePriceGapCauseCounts;
};

export type PurchasingMaterialsAveragePriceGapRow = {
  materialCode: string;
  materialTitle: string;
  unitOfMeasurement: MaterialUnit;
  unitPrice: number;
  weightedAveragePurchasePrice: number;
  ratio: number;
  lineCount: number;
  totalQuantityPurchased: number;
  cause: AveragePriceGapCause;
};

export type PurchasingMaterialsAveragePriceGaps = {
  summary: PurchasingMaterialsAveragePriceGapSummary;
  rows: PurchasingMaterialsAveragePriceGapRow[];
};
