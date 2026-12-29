export type ListFilters = Record<string, string | number | boolean | string[] | null | undefined>;

/**
 * Central React Query cache keys for the app.
 *
 * Keys form a hierarchy so you can invalidate a broad group or one exact query:
 *
 * - `all`       - prefix for everything under a resource (e.g. all supplier caches)
 * - `lists()`   - prefix for every list query of that resource
 * - `list(f)`   - one list for a specific filter set (page, search, …)
 * - `details()` - prefix for every single-item (detail) query
 * - `detail(id)`- one item by id
 *
 * Example: invalidating `queryKeys.suppliers.all` refreshes lists, details, addresses, contact persons, and certificates.
 * Invalidating `queryKeys.suppliers.detail(id)` refreshes only that supplier (and nested keys that start with it).
 */
export const queryKeys = {
  locations: {
    all: ["locations"] as const,
  },
  categories: {
    all: ["categories"] as const,
    material: ["categories", "material"] as const,
    product: ["categories", "product"] as const,
  },
  departments: {
    all: ["departments"] as const,
  },
  productionDepartmentManagers: {
    all: ["production-department-managers"] as const,
  },
  roles: {
    all: ["roles"] as const,
    lists: () => [...queryKeys.roles.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.roles.lists(), filters] as const,
    details: () => [...queryKeys.roles.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.roles.details(), id] as const,
  },
  users: {
    all: ["users"] as const,
    lists: () => [...queryKeys.users.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.users.lists(), filters] as const,
    lookup: (filters: ListFilters) => [...queryKeys.users.lists(), "lookup", filters] as const,
    details: () => [...queryKeys.users.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.users.details(), id] as const,
  },
  suppliers: {
    all: ["suppliers"] as const,
    lists: () => [...queryKeys.suppliers.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.suppliers.lists(), filters] as const,
    details: () => [...queryKeys.suppliers.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.suppliers.details(), id] as const,
    addresses: (id: string) => [...queryKeys.suppliers.detail(id), "addresses"] as const,
    contactPersons: (id: string) => [...queryKeys.suppliers.detail(id), "contact-persons"] as const,
    advancePaymentCertificates: (id: string) => [...queryKeys.suppliers.detail(id), "advance-payment-certificates"] as const,
  },
  customers: {
    all: ["customers"] as const,
    lists: () => [...queryKeys.customers.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.customers.lists(), filters] as const,
    details: () => [...queryKeys.customers.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.customers.details(), id] as const,
    addresses: (id: string) => [...queryKeys.customers.detail(id), "addresses"] as const,
    contactPersons: (id: string) => [...queryKeys.customers.detail(id), "contact-persons"] as const,
    mergePreview: (id: string, removeId: string | null) =>
      [...queryKeys.customers.detail(id), "merge-preview", removeId] as const,
  },
  contracts: {
    all: ["contracts"] as const,
    lists: () => [...queryKeys.contracts.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.contracts.lists(), filters] as const,
    byProduct: (code: string) => [...queryKeys.contracts.all, "by-product", code] as const,
    byProductList: (code: string, filters: ListFilters) => [...queryKeys.contracts.byProduct(code), filters] as const,
    byMaterial: (code: string) => [...queryKeys.contracts.all, "by-material", code] as const,
    byMaterialList: (code: string, filters: ListFilters) => [...queryKeys.contracts.byMaterial(code), filters] as const,
    details: () => [...queryKeys.contracts.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.contracts.details(), id] as const,
    boq: (id: string, items: { contractItemId: string; quantity: number }[]) =>
      [...queryKeys.contracts.detail(id), "boq", items] as const,
  },
  customerReceptions: {
    all: ["customer-receptions"] as const,
    lists: () => [...queryKeys.customerReceptions.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.customerReceptions.lists(), filters] as const,
    details: () => [...queryKeys.customerReceptions.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.customerReceptions.details(), id] as const,
    nextLegacyNumber: () => [...queryKeys.customerReceptions.all, "next-legacy-number"] as const,
  },
  customerReturns: {
    all: ["customer-returns"] as const,
    lists: () => [...queryKeys.customerReturns.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.customerReturns.lists(), filters] as const,
    details: () => [...queryKeys.customerReturns.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.customerReturns.details(), id] as const,
    returnable: (contractId: string, excludeReturnId?: string | null) =>
      [...queryKeys.customerReturns.all, "returnable", contractId, excludeReturnId ?? ""] as const,
  },
  productionPlans: {
    all: ["production-plans"] as const,
    board: (department: string, filters: ListFilters) =>
      [...queryKeys.productionPlans.all, "board", department, filters] as const,
    details: () => [...queryKeys.productionPlans.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.productionPlans.details(), id] as const,
    eligible: (department: string, contractId: string) =>
      [...queryKeys.productionPlans.all, "eligible", department, contractId] as const,
    contracts: (keyword: string) => [...queryKeys.productionPlans.all, "contracts", keyword] as const,
  },
  productUnits: {
    all: ["product-units"] as const,
    lists: () => [...queryKeys.productUnits.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.productUnits.lists(), filters] as const,
    details: () => [...queryKeys.productUnits.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.productUnits.details(), id] as const,
  },
  products: {
    all: ["products"] as const,
    lists: () => [...queryKeys.products.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.products.lists(), filters] as const,
    details: () => [...queryKeys.products.all, "detail"] as const,
    detail: (code: string) => [...queryKeys.products.details(), code] as const,
    dimensions: (code: string) => [...queryKeys.products.detail(code), "dimensions"] as const,
    dimensionDeleteImpact: (code: string, dimensionId: string) =>
      [...queryKeys.products.dimensions(code), dimensionId, "delete-impact"] as const,
    dimensionDrawings: (code: string, dimensionId: string) =>
      [...queryKeys.products.dimensions(code), dimensionId, "drawings"] as const,
    dimensionDrawingFile: (code: string, dimensionId: string, drawingId: string) =>
      [...queryKeys.products.dimensionDrawings(code, dimensionId), drawingId, "file"] as const,
    productionRoutes: (code: string) => [...queryKeys.products.detail(code), "production-routes"] as const,
  },
  materials: {
    all: ["materials"] as const,
    lists: () => [...queryKeys.materials.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.materials.lists(), filters] as const,
    deletedLists: () => [...queryKeys.materials.all, "deleted-list"] as const,
    deletedList: (filters: ListFilters) => [...queryKeys.materials.deletedLists(), filters] as const,
    details: () => [...queryKeys.materials.all, "detail"] as const,
    detail: (code: string) => [...queryKeys.materials.details(), code] as const,
    lastPurchasePrice: (code: string) => [...queryKeys.materials.detail(code), "last-purchase-price"] as const,
    typeChangeImpact: (code: string, targetType: string | null) =>
      [...queryKeys.materials.detail(code), "type-change-impact", targetType] as const,
    deleteImpact: (code: string) => [...queryKeys.materials.detail(code), "delete-impact"] as const,
    mergePreview: (code: string, removeCode: string | null) =>
      [...queryKeys.materials.detail(code), "merge-preview", removeCode] as const,
    changeHistories: (code: string) => [...queryKeys.materials.detail(code), "change-history"] as const,
    changeHistory: (code: string, page: number) => [...queryKeys.materials.changeHistories(code), page] as const,
  },
  mmBoms: {
    all: ["mm-boms"] as const,
    details: () => [...queryKeys.mmBoms.all, "detail"] as const,
    detail: (manufacturedMaterialCode: string) => [...queryKeys.mmBoms.details(), manufacturedMaterialCode] as const,
  },
  boms: {
    all: ["boms"] as const,
    details: () => [...queryKeys.boms.all, "detail"] as const,
    detail: (dimensionId: string) => [...queryKeys.boms.details(), dimensionId] as const,
    usages: (materialCode: string) => [...queryKeys.boms.all, "usages", materialCode] as const,
  },
  inventoryTransactions: {
    all: ["inventory-transactions"] as const,
    lists: () => [...queryKeys.inventoryTransactions.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.inventoryTransactions.lists(), filters] as const,
    details: () => [...queryKeys.inventoryTransactions.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.inventoryTransactions.details(), id] as const,
  },
  legacyIssuePermits: {
    all: ["legacy-issue-permits"] as const,
    lists: () => [...queryKeys.legacyIssuePermits.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.legacyIssuePermits.lists(), filters] as const,
    notedItems: (filters: ListFilters) => [...queryKeys.legacyIssuePermits.all, "noted-items", filters] as const,
    emptyItemPermits: (filters: ListFilters) =>
      [...queryKeys.legacyIssuePermits.all, "empty-item-permits", filters] as const,
    details: () => [...queryKeys.legacyIssuePermits.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.legacyIssuePermits.details(), id] as const,
    neighbors: (id: string, filters: ListFilters) =>
      [...queryKeys.legacyIssuePermits.detail(id), "neighbors", filters] as const,
  },
  materialPurchaseOrders: {
    all: ["material-purchase-orders"] as const,
    lists: () => [...queryKeys.materialPurchaseOrders.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.materialPurchaseOrders.lists(), filters] as const,
    details: () => [...queryKeys.materialPurchaseOrders.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.materialPurchaseOrders.details(), id] as const,
    receipts: {
      all: () => [...queryKeys.materialPurchaseOrders.all, "receipts"] as const,
      lists: () => [...queryKeys.materialPurchaseOrders.receipts.all(), "list"] as const,
      list: (filters: ListFilters) => [...queryKeys.materialPurchaseOrders.receipts.lists(), filters] as const,
      details: () => [...queryKeys.materialPurchaseOrders.receipts.all(), "detail"] as const,
      detail: (id: string) => [...queryKeys.materialPurchaseOrders.receipts.details(), id] as const,
    },
  },
  supplierInvoices: {
    all: ["supplier-invoices"] as const,
    lists: () => [...queryKeys.supplierInvoices.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.supplierInvoices.lists(), filters] as const,
    details: () => [...queryKeys.supplierInvoices.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.supplierInvoices.details(), id] as const,
    pdf: (id: string, filename: string | null) => [...queryKeys.supplierInvoices.detail(id), "pdf", filename] as const,
  },
  materialPurchaseRequisitions: {
    all: ["material-purchase-requisitions"] as const,
    lists: () => [...queryKeys.materialPurchaseRequisitions.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.materialPurchaseRequisitions.lists(), filters] as const,
    details: () => [...queryKeys.materialPurchaseRequisitions.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.materialPurchaseRequisitions.details(), id] as const,
    openItems: (materialCode?: string, excludeMaterialPurchaseOrderId?: string) =>
      [
        ...queryKeys.materialPurchaseRequisitions.all,
        "open-items",
        materialCode ?? null,
        excludeMaterialPurchaseOrderId ?? null,
      ] as const,
  },
  requestForQuotations: {
    all: ["request-for-quotations"] as const,
    lists: () => [...queryKeys.requestForQuotations.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.requestForQuotations.lists(), filters] as const,
    details: () => [...queryKeys.requestForQuotations.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.requestForQuotations.details(), id] as const,
    quotationItems: (supplierId: string, materialCode?: string) =>
      [...queryKeys.requestForQuotations.all, "quotation-items", supplierId, materialCode ?? null] as const,
  },
  reports: {
    all: ["reports"] as const,
    materials: {
      all: ["reports", "materials"] as const,
      inventorySummary: () => [...queryKeys.reports.materials.all, "inventory-summary"] as const,
      categoryStats: (mainCategoryId: string) =>
        [...queryKeys.reports.materials.all, "category-stats", mainCategoryId] as const,
      legacyIssuePermitSummary: (filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.materials.all, "legacy-issue-permit-summary", filters] as const,
      issuePermitHistory: (materialCode: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.materials.all, "issue-permit-history", materialCode, filters] as const,
      currentQuantities: () => [...queryKeys.reports.materials.all, "current-quantities"] as const,
      stockCard: (materialCode: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.materials.all, "stock-card", materialCode, filters] as const,
      currentQuantitiesLegacy: () => [...queryKeys.reports.materials.all, "current-quantities-legacy"] as const,
      stockCardLegacy: (materialCode: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.materials.all, "stock-card-legacy", materialCode, filters] as const,
    },
    purchasingMaterials: {
      all: ["reports", "purchasing-materials"] as const,
      spendingSummary: (filters?: { from?: string; to?: string; groupBy?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "spending-summary", filters] as const,
      priceHistory: (materialCode: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "price-history", materialCode, filters] as const,
      categoryStats: (mainCategoryId: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "category-stats", mainCategoryId, filters] as const,
      subCategoryStats: (subCategoryId: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "subcategory-stats", subCategoryId, filters] as const,
      supplierStats: (supplierId: string, filters?: { from?: string; to?: string; groupBy?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "supplier-stats", supplierId, filters] as const,
      supplierComparison: (supplierAId: string, supplierBId: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "supplier-comparison", supplierAId, supplierBId, filters] as const,
      totalAmountMismatches: (filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "total-amount-mismatches", filters] as const,
      priceOutliers: (filters?: { from?: string; to?: string; threshold?: number }) =>
        [...queryKeys.reports.purchasingMaterials.all, "price-outliers", filters] as const,
      averagePriceGaps: (filters?: { from?: string; to?: string; threshold?: number }) =>
        [...queryKeys.reports.purchasingMaterials.all, "average-price-gaps", filters] as const,
      requisitionFollowUp: (productionSubDepartment: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "requisition-follow-up", productionSubDepartment, filters] as const,
      requisitionHistory: (materialCode: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.purchasingMaterials.all, "requisition-history", materialCode, filters] as const,
    },
    accounting: {
      all: ["reports", "accounting"] as const,
      supplierInvoices: (supplierId: string, filters?: { from?: string; to?: string; groupBy?: string }) =>
        [...queryKeys.reports.accounting.all, "supplier-invoices", supplierId, filters] as const,
    },
    production: {
      all: ["reports", "production"] as const,
      bomFollowUp: (filters?: {
        bomStatus?: string;
        mainCategoryId?: string;
        subCategoryId?: string;
        keyword?: string;
        isStandard?: boolean;
        emptyOnly?: boolean;
      }) => [...queryKeys.reports.production.all, "bom-follow-up", filters] as const,
    },
    sales: {
      all: ["reports", "sales"] as const,
      contractsSummary: (filters?: { from?: string; to?: string; sort?: string }) =>
        [...queryKeys.reports.sales.all, "contracts-summary", filters] as const,
      itemSales: (filters?: {
        from?: string;
        to?: string;
        sort?: string;
        mainCategoryId?: string;
        subCategoryId?: string;
        scope?: string;
      }) => [...queryKeys.reports.sales.all, "item-sales", filters] as const,
      productHistory: (productCode: string, filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.sales.all, "product-history", productCode, filters] as const,
      customerSales: (customerId: string, filters?: { from?: string; to?: string; sort?: string }) =>
        [...queryKeys.reports.sales.all, "customer-sales", customerId, filters] as const,
      contractReceptions: (filters?: { from?: string; to?: string }) =>
        [...queryKeys.reports.sales.all, "contract-receptions", filters] as const,
    },
  },
  dashboard: {
    all: ["dashboard"] as const,
    quickStats: () => [...queryKeys.dashboard.all, "quick-stats"] as const,
  },
  profile: {
    all: ["profile"] as const,
  },
  auditLogs: {
    all: ["audit-logs"] as const,
    lists: () => [...queryKeys.auditLogs.all, "list"] as const,
    list: (filters: ListFilters) => [...queryKeys.auditLogs.lists(), filters] as const,
    details: () => [...queryKeys.auditLogs.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.auditLogs.details(), id] as const,
    operationNames: (keyword: string) => [...queryKeys.auditLogs.all, "operation-names", keyword] as const,
  },
};
