import type { SalesContractsSummarySort } from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import type { SalesItemSalesScope } from "@/lib/constants/enums/derived/sales-item-sales-scope";
import type { MaterialType } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductSourceType } from "@/lib/constants/enums/product-source-types";

export type SalesContractsSummaryOrigin = "offer" | "preview" | "inquiry_only" | "legacy";

export type SalesContractsSummaryLineKind = "product" | "supplied_product" | "material";

export type { SalesContractsSummarySort, SalesItemSalesScope };

export type SalesContractsSummaryOverview = {
  contractCount: number;
  totalAmount: number;
  pricedCount: number;
  unpricedCount: number;
  avgAmount: number;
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
  distinctCustomerCount: number;
  withDiscountCount: number;
  withNotesCount: number;
  factoryFulfillmentCount: number;
  deliveryAddressCount: number;
  withDeliveryTimeCount: number;
  startedCount: number;
  activeLineCount: number;
  cancelledLineCount: number;
  productLineCount: number;
  materialLineCount: number;
  unpricedLineCount: number;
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

export type SalesContractsSummaryByLineKind = {
  kind: SalesContractsSummaryLineKind;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesContractsSummaryTopCustomer = {
  customerId: string;
  customerName: string;
  contractCount: number;
  totalAmount: number;
  unpricedCount: number;
};

export type SalesContractsSummaryTopProduct = {
  productCode: string;
  productTitle: string;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesContractsSummaryTopSuppliedProduct = {
  materialCode: string;
  materialTitle: string;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesContractsSummaryTopMaterial = {
  materialCode: string;
  materialTitle: string;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesContractsSummary = {
  overview: SalesContractsSummaryOverview;
  byMonth: SalesContractsSummaryByMonth[];
  byOrigin: SalesContractsSummaryByOrigin[];
  byLineKind: SalesContractsSummaryByLineKind[];
  topCustomers: SalesContractsSummaryTopCustomer[];
  topProducts: SalesContractsSummaryTopProduct[];
  topSuppliedProducts: SalesContractsSummaryTopSuppliedProduct[];
  topMaterials: SalesContractsSummaryTopMaterial[];
  sort: SalesContractsSummarySort;
};

export type SalesItemSalesByKind = {
  kind: SalesContractsSummaryLineKind;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesItemSalesByMainCategory = {
  mainCategoryId: string;
  mainCategoryTitle: string;
  productCount: number;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesItemSalesBySubCategory = {
  mainCategoryId: string;
  mainCategoryTitle: string;
  subCategoryId: string;
  subCategoryTitle: string;
  productCount: number;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesItemSalesProductRow = {
  code: string;
  title: string;
  mainCategoryId: string;
  mainCategoryTitle: string;
  subCategoryId: string;
  subCategoryTitle: string;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesItemSalesMaterialRow = {
  code: string;
  title: string;
  materialType: MaterialType;
  mainCategoryId: string;
  mainCategoryTitle: string;
  subCategoryId: string;
  subCategoryTitle: string;
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesItemSales = {
  byKind: SalesItemSalesByKind[];
  byMainCategory: SalesItemSalesByMainCategory[];
  bySubCategory: SalesItemSalesBySubCategory[];
  products: SalesItemSalesProductRow[];
  suppliedProducts: SalesItemSalesMaterialRow[];
  materials: SalesItemSalesMaterialRow[];
  sort: SalesContractsSummarySort;
  scope: SalesItemSalesScope;
  mainCategoryId: string | null;
  subCategoryId: string | null;
};

export type SalesProductHistoryProduct = {
  code: string;
  title: string;
  sourceType: ProductSourceType;
};

export type SalesProductHistoryOverview = {
  lineCount: number;
  contractCount: number;
  totalQuantity: number;
  totalAmount: number;
  unpricedLineCount: number;
};

export type SalesProductHistoryDimension = {
  id: string;
  length: number | null;
  depth: number | null;
  diameter: number | null;
  height: number;
};

export type SalesProductHistoryEntry = {
  contractItemId: string;
  contractId: string;
  contractCode: string;
  contractCreatedAt: string;
  customerId: string;
  customerName: string;
  quantity: number;
  unitPrice: number | null;
  amount: number | null;
  productDimension: SalesProductHistoryDimension | null;
};

export type SalesProductHistory = {
  product: SalesProductHistoryProduct;
  overview: SalesProductHistoryOverview;
  entries: SalesProductHistoryEntry[];
};

export type SalesCustomerSalesCustomer = {
  id: string;
  code: string;
  name: string;
};

export type SalesCustomerSalesContractRow = {
  id: string;
  code: string;
  legacyNumber: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  deliveryTime: string | null;
  totalAmount: number | null;
  discountPct: number | null;
  origin: SalesContractsSummaryOrigin;
  isFactoryFulfillment: boolean;
  activeLineCount: number;
};

export type SalesCustomerSales = {
  customer: SalesCustomerSalesCustomer;
  overview: SalesContractsSummaryOverview;
  byMonth: SalesContractsSummaryByMonth[];
  byLineKind: SalesContractsSummaryByLineKind[];
  contracts: SalesCustomerSalesContractRow[];
  products: SalesItemSalesProductRow[];
  suppliedProducts: SalesItemSalesMaterialRow[];
  materials: SalesItemSalesMaterialRow[];
  sort: SalesContractsSummarySort;
};

export type SalesContractReceptionQtyPart = {
  unit: MaterialUnit;
  quantity: number;
};

export type SalesContractReceptionQty = {
  quantity: number | null;
  unit: MaterialUnit | null;
  parts: SalesContractReceptionQtyPart[] | null;
};

export type SalesContractReceptionColumn = {
  id: string;
  title: string;
  legacyCode: string;
};

export type SalesContractReceptionRow = {
  id: string;
  code: string;
  reviewNumber: string;
  legacyNumber: string | null;
  workOrderNumber: string | null;
  customerId: string;
  customerName: string;
  createdAt: string;
  startedAt: string | null;
  deliveryTime: string | null;
  cancelledAt: string | null;
  products: Record<string, SalesContractReceptionQty>;
  productsTotal: SalesContractReceptionQty;
  productsReceived: SalesContractReceptionQty;
  suppliedProducts: Record<string, SalesContractReceptionQty>;
  suppliedTotal: SalesContractReceptionQty;
  suppliedReceived: SalesContractReceptionQty;
  materials: Record<string, SalesContractReceptionQty>;
  materialsTotal: SalesContractReceptionQty;
  materialsReceived: SalesContractReceptionQty;
  grandTotal: SalesContractReceptionQty;
  grandReceived: SalesContractReceptionQty;
};

export type SalesContractReceptions = {
  columns: {
    products: SalesContractReceptionColumn[];
    suppliedProducts: SalesContractReceptionColumn[];
    materials: SalesContractReceptionColumn[];
  };
  rows: SalesContractReceptionRow[];
  totals: {
    products: Record<string, SalesContractReceptionQty>;
    productsTotal: SalesContractReceptionQty;
    productsReceived: SalesContractReceptionQty;
    suppliedProducts: Record<string, SalesContractReceptionQty>;
    suppliedTotal: SalesContractReceptionQty;
    suppliedReceived: SalesContractReceptionQty;
    materials: Record<string, SalesContractReceptionQty>;
    materialsTotal: SalesContractReceptionQty;
    materialsReceived: SalesContractReceptionQty;
    grandTotal: SalesContractReceptionQty;
    grandReceived: SalesContractReceptionQty;
  };
};

