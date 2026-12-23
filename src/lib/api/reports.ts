import type { PrivateRequest } from "@/types/api";
import type {
  AccountingSupplierInvoicesReport,
  MaterialsCategoryStats,
  MaterialsInventorySummary,
  MaterialsIssuePermitHistory,
  MaterialsCurrentQuantities,
  MaterialsStockCard,
  LegacyIssuePermitSummary,
  PurchasingMaterialsCategoryStats,
  PurchasingMaterialsSpendingSummary,
  PurchasingMaterialsPriceHistory,
  PurchasingMaterialsSubCategoryStats,
  PurchasingMaterialsSupplierStats,
  PurchasingMaterialsSupplierComparison,
  PurchasingMaterialsTotalAmountMismatches,
  PurchasingMaterialsRequisitionFollowUp,
  PurchasingMaterialsRequisitionHistory,
  PurchasingMaterialsPriceOutliers,
  PurchasingMaterialsAveragePriceGaps,
  ProductionBomFollowUpReport,
  SalesContractsSummary,
  SalesContractReceptions,
  SalesCustomerSales,
  SalesItemSales,
  SalesProductHistory,
} from "@/types/reports";

const reportsApi = {
  materials: {
    async getInventorySummary({ privateRequest, signal }: { privateRequest: PrivateRequest; signal?: AbortSignal }) {
      return await privateRequest<MaterialsInventorySummary>({
        url: "reports/materials/inventory-summary",
        signal,
      });
    },

    async getCategoryStats({
      privateRequest,
      mainCategoryId,
      signal,
    }: {
      privateRequest: PrivateRequest;
      mainCategoryId: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<MaterialsCategoryStats>({
        url: "reports/materials/category-stats",
        params: { mainCategoryId },
        signal,
      });
    },

    async getCurrentQuantities({ privateRequest, signal }: { privateRequest: PrivateRequest; signal?: AbortSignal }) {
      return await privateRequest<MaterialsCurrentQuantities>({
        url: "reports/materials/current-quantities",
        signal,
      });
    },

    async getStockCard({
      privateRequest,
      materialCode,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      materialCode: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<MaterialsStockCard>({
        url: "reports/materials/stock-card",
        params: { materialCode, from, to },
        signal,
      });
    },

    async getCurrentQuantitiesLegacy({ privateRequest, signal }: { privateRequest: PrivateRequest; signal?: AbortSignal }) {
      return await privateRequest<MaterialsCurrentQuantities>({
        url: "reports/materials/current-quantities-legacy",
        signal,
      });
    },

    async getStockCardLegacy({
      privateRequest,
      materialCode,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      materialCode: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<MaterialsStockCard>({
        url: "reports/materials/stock-card-legacy",
        params: { materialCode, from, to },
        signal,
      });
    },

    async getLegacyIssuePermitSummary({
      privateRequest,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<LegacyIssuePermitSummary>({
        url: "reports/materials/legacy-issue-permit-summary",
        params: { from, to },
        signal,
      });
    },

    async getIssuePermitHistory({
      privateRequest,
      materialCode,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      materialCode: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<MaterialsIssuePermitHistory>({
        url: "reports/materials/issue-permit-history",
        params: { materialCode, from, to },
        signal,
      });
    },
  },

  purchasingMaterials: {
    async getSpendingSummary({
      privateRequest,
      from,
      to,
      groupBy,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      groupBy?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsSpendingSummary>({
        url: "reports/purchasing-materials/spending-summary",
        params: { from, to, groupBy },
        signal,
      });
    },

    async getPriceHistory({
      privateRequest,
      materialCode,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      materialCode: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsPriceHistory>({
        url: "reports/purchasing-materials/price-history",
        params: { materialCode, from, to },
        signal,
      });
    },

    async getCategoryStats({
      privateRequest,
      mainCategoryId,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      mainCategoryId: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsCategoryStats>({
        url: "reports/purchasing-materials/category-stats",
        params: { mainCategoryId, from, to },
        signal,
      });
    },

    async getSubCategoryStats({
      privateRequest,
      subCategoryId,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      subCategoryId: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsSubCategoryStats>({
        url: "reports/purchasing-materials/subcategory-stats",
        params: { subCategoryId, from, to },
        signal,
      });
    },

    async getSupplierStats({
      privateRequest,
      supplierId,
      from,
      to,
      groupBy,
      signal,
    }: {
      privateRequest: PrivateRequest;
      supplierId: string;
      from?: string;
      to?: string;
      groupBy?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsSupplierStats>({
        url: "reports/purchasing-materials/supplier-stats",
        params: { supplierId, from, to, groupBy },
        signal,
      });
    },

    async getSupplierComparison({
      privateRequest,
      supplierAId,
      supplierBId,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      supplierAId: string;
      supplierBId: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsSupplierComparison>({
        url: "reports/purchasing-materials/supplier-comparison",
        params: { supplierAId, supplierBId, from, to },
        signal,
      });
    },

    async getTotalAmountMismatches({
      privateRequest,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsTotalAmountMismatches>({
        url: "reports/purchasing-materials/total-amount-mismatches",
        params: { from, to },
        signal,
      });
    },

    async getPriceOutliers({
      privateRequest,
      from,
      to,
      threshold,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      threshold?: number;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsPriceOutliers>({
        url: "reports/purchasing-materials/price-outliers",
        params: { from, to, threshold },
        signal,
      });
    },

    async getAveragePriceGaps({
      privateRequest,
      from,
      to,
      threshold,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      threshold?: number;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsAveragePriceGaps>({
        url: "reports/purchasing-materials/average-price-gaps",
        params: { from, to, threshold },
        signal,
      });
    },

    async getRequisitionFollowUp({
      privateRequest,
      productionSubDepartment,
      forStock,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      productionSubDepartment?: string;
      forStock?: boolean;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsRequisitionFollowUp>({
        url: "reports/purchasing-materials/requisition-follow-up",
        params: {
          productionSubDepartment: forStock ? undefined : productionSubDepartment,
          forStock: forStock ? true : undefined,
          from,
          to,
        },
        signal,
      });
    },

    async downloadRequisitionFollowUpExcel({
      privateRequest,
      from,
      to,
      approvedOnly = false,
      locale,
    }: {
      privateRequest: PrivateRequest;
      from: string;
      to: string;
      approvedOnly?: boolean;
      locale: "en" | "ar";
    }) {
      return await privateRequest<null>({
        url: "reports/purchasing-materials/requisition-follow-up/excel",
        params: { from, to, ...(approvedOnly ? { approvedOnly: true } : {}) },
        download: true,
        filename: buildRequisitionFollowUpExcelFilename({ from, to, approvedOnly, locale }),
      });
    },

    async getRequisitionHistory({
      privateRequest,
      materialCode,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      materialCode: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<PurchasingMaterialsRequisitionHistory>({
        url: "reports/purchasing-materials/requisition-history",
        params: { materialCode, from, to },
        signal,
      });
    },
  },

  accounting: {
    async getSupplierInvoices({
      privateRequest,
      supplierId,
      from,
      to,
      groupBy,
      signal,
    }: {
      privateRequest: PrivateRequest;
      supplierId: string;
      from?: string;
      to?: string;
      groupBy?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<AccountingSupplierInvoicesReport>({
        url: "reports/accounting/supplier-invoices",
        params: { supplierId, from, to, groupBy },
        signal,
      });
    },
  },

  production: {
    async getBomFollowUp({
      privateRequest,
      bomStatus,
      mainCategoryId,
      subCategoryId,
      keyword,
      isStandard,
      emptyOnly,
      signal,
    }: {
      privateRequest: PrivateRequest;
      bomStatus?: string;
      mainCategoryId?: string;
      subCategoryId?: string;
      keyword?: string;
      isStandard?: boolean;
      emptyOnly?: boolean;
      signal?: AbortSignal;
    }) {
      return await privateRequest<ProductionBomFollowUpReport>({
        url: "reports/production/bom-follow-up",
        params: {
          bomStatus,
          mainCategoryId,
          subCategoryId,
          keyword,
          isStandard: isStandard === undefined ? undefined : String(isStandard),
          emptyOnly: emptyOnly === undefined ? undefined : String(emptyOnly),
        },
        signal,
      });
    },
  },

  sales: {
    async getContractsSummary({
      privateRequest,
      from,
      to,
      sort,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      sort?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<SalesContractsSummary>({
        url: "reports/sales/contracts-summary",
        params: { from, to, sort },
        signal,
      });
    },

    async getItemSales({
      privateRequest,
      from,
      to,
      sort,
      mainCategoryId,
      subCategoryId,
      scope,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      sort?: string;
      mainCategoryId?: string;
      subCategoryId?: string;
      scope?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<SalesItemSales>({
        url: "reports/sales/item-sales",
        params: { from, to, sort, mainCategoryId, subCategoryId, scope },
        signal,
      });
    },

    async getProductHistory({
      privateRequest,
      productCode,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      productCode: string;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<SalesProductHistory>({
        url: "reports/sales/product-history",
        params: { productCode, from, to },
        signal,
      });
    },

    async getCustomerSales({
      privateRequest,
      customerId,
      from,
      to,
      sort,
      signal,
    }: {
      privateRequest: PrivateRequest;
      customerId: string;
      from?: string;
      to?: string;
      sort?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<SalesCustomerSales>({
        url: "reports/sales/customer-sales",
        params: { customerId, from, to, sort },
        signal,
      });
    },

    async getContractReceptions({
      privateRequest,
      from,
      to,
      signal,
    }: {
      privateRequest: PrivateRequest;
      from?: string;
      to?: string;
      signal?: AbortSignal;
    }) {
      return await privateRequest<SalesContractReceptions>({
        url: "reports/sales/contract-receptions",
        params: { from, to },
        signal,
      });
    },
  },
};

function buildRequisitionFollowUpExcelFilename({
  from,
  to,
  approvedOnly,
  locale,
}: {
  from: string;
  to: string;
  approvedOnly: boolean;
  locale: "en" | "ar";
}): string {
  const title =
    locale === "ar"
      ? approvedOnly
        ? "متابعة طلبات الشراء المعتمدة"
        : "متابعة طلبات الشراء"
      : approvedOnly
        ? "Approved Purchase Requisition Follow-up"
        : "Purchase Requisition Follow-up";
  const range = locale === "ar" ? `من ${from} إلى ${to}` : `from ${from} to ${to}`;
  return sanitizeDownloadFilename(`${title} - ${range}.xlsx`);
}

function sanitizeDownloadFilename(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export default reportsApi;
