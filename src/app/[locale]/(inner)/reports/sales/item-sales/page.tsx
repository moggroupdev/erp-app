"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Boxes, Package } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useProductCategories from "@/hooks/reference/use-product-categories";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import {
  SALES_CONTRACTS_SUMMARY_SORT_DEFAULT,
  getSalesContractsSummarySortLabel,
  resolveSalesContractsSummarySort,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import {
  SALES_ITEM_SALES_SCOPE_DEFAULT,
  getSalesItemSalesScopeLabel,
  resolveSalesItemSalesScope,
  type SalesItemSalesScope,
} from "@/lib/constants/enums/derived/sales-item-sales-scope";
import { formatDate } from "@/lib/helpers/date-formaters";
import ErrorSection from "@/components/ui/sections/error";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import ReportPageHeader from "@/components/ui/report-page-header";
import SalesItemSalesPrintDocument from "@/components/documents/sales/sales-item-sales-print-document";
import ReportSkeleton from "../components/report-skeleton";
import ReportFilters from "./components/report-filters";
import KindSummaryTable from "./components/kind-summary-table";
import CategoriesTable from "./components/categories-table";
import ProductsTable from "./components/products-table";
import MaterialsTable from "./components/materials-table";

const PAGE_TITLE = {
  en: "Item Sales",
  ar: "مبيعات الأصناف",
};

const PAGE_SUBTITLE = {
  en: "Full sales listing of MOG products, supplied products, and materials and spare parts from active contract review lines by created date.",
  ar: "قائمة كاملة بمبيعات منتجات موج والمنتجات الموردة والمواد وقطع الغيار من بنود مراجعات العقود النشطة حسب تاريخ الإنشاء.",
};

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const { helpers: categoryHelpers } = useProductCategories();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const sort = resolveSalesContractsSummarySort(searchParams.get("sort"));
  const mainCategoryId = searchParams.get("mainCategoryId");
  const subCategoryId = searchParams.get("subCategoryId");
  const scope = resolveSalesItemSalesScope(searchParams.get("scope"));

  function updateQuery(patch: {
    from?: string | null;
    to?: string | null;
    sort?: SalesContractsSummarySort | null;
    mainCategoryId?: string | null;
    subCategoryId?: string | null;
    scope?: SalesItemSalesScope | null;
  }) {
    const params = new URLSearchParams(searchParams.toString());

    if ("from" in patch) {
      if (patch.from) params.set("from", patch.from);
      else params.delete("from");
    }
    if ("to" in patch) {
      if (patch.to) params.set("to", patch.to);
      else params.delete("to");
    }
    if ("sort" in patch) {
      if (patch.sort && patch.sort !== SALES_CONTRACTS_SUMMARY_SORT_DEFAULT) params.set("sort", patch.sort);
      else params.delete("sort");
    }
    if ("mainCategoryId" in patch) {
      if (patch.mainCategoryId) params.set("mainCategoryId", patch.mainCategoryId);
      else params.delete("mainCategoryId");
    }
    if ("subCategoryId" in patch) {
      if (patch.subCategoryId) params.set("subCategoryId", patch.subCategoryId);
      else params.delete("subCategoryId");
    }
    if ("scope" in patch) {
      if (patch.scope && patch.scope !== SALES_ITEM_SALES_SCOPE_DEFAULT) params.set("scope", patch.scope);
      else params.delete("scope");
    }

    params.delete("categoriesSort");

    const query = params.toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }

  const filters = {
    from: from || undefined,
    to: to || undefined,
    sort,
    mainCategoryId: mainCategoryId || undefined,
    subCategoryId: subCategoryId || undefined,
    scope: scope === SALES_ITEM_SALES_SCOPE_DEFAULT ? undefined : scope,
  };

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.reports.sales.itemSales(filters),
    queryFn: ({ signal }) => reportsApi.sales.getItemSales({ privateRequest, ...filters, signal }),
    staleTime: staleTimes.reports.salesItemSales,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";
  const reportTitle = translate(PAGE_TITLE.en, PAGE_TITLE.ar);
  const printDate = new Date().toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", { dateStyle: "long" });
  const printDateSuffix =
    from && to
      ? translate(
          `from ${formatDate(from, locale)} to ${formatDate(to, locale)}`,
          `من ${formatDate(from, locale)} إلى ${formatDate(to, locale)}`,
        )
      : printDate;
  const printTitle = `${translate("Report", "تقرير")} - ${reportTitle} - ${printDateSuffix}`;

  const showProducts = scope === "all" || scope === "product";
  const showSupplied = scope === "all" || scope === "supplied_product";
  const showMaterials = scope === "all" || scope === "material";

  const appliedFilters = useMemo(() => {
    const items: { label: string; value: string }[] = [];

    if (from) {
      items.push({
        label: translate("From", "من"),
        value: formatDate(from, locale),
      });
    }
    if (to) {
      items.push({
        label: translate("To", "إلى"),
        value: formatDate(to, locale),
      });
    }
    if (scope !== SALES_ITEM_SALES_SCOPE_DEFAULT) {
      items.push({
        label: translate("Item kind", "نوع الصنف"),
        value: getSalesItemSalesScopeLabel(scope, locale),
      });
    }
    if (mainCategoryId) {
      const main = categoryHelpers.getProductCategoryMainById(mainCategoryId);
      items.push({
        label: translate("Main category", "الفئة الرئيسية"),
        value: main?.title ?? mainCategoryId,
      });
    }
    if (subCategoryId) {
      const sub = categoryHelpers.getProductCategorySubById(subCategoryId);
      items.push({
        label: translate("Subcategory", "الفئة الفرعية"),
        value: sub?.title ?? subCategoryId,
      });
    }
    items.push({
      label: translate("Sort rankings by", "ترتيب القوائم حسب"),
      value: getSalesContractsSummarySortLabel(sort, translate),
    });

    return items;
  }, [from, to, scope, mainCategoryId, subCategoryId, sort, categoryHelpers, locale, translate]);

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[
          { label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" },
          { label: { en: "Reports", ar: "التقارير" }, href: "/reports" },
          { label: { en: "Sales Reports", ar: "تقارير المبيعات" }, href: "/reports/sales" },
          { label: PAGE_TITLE },
        ]}
        icon={Package}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          <div className="flex items-center gap-3 sm:gap-4">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {data && !isFetching && !errorMessage && (
              <PrintDocument title={printTitle} buttonType="icon" paperWidth={210} paperHeight={297}>
                <SalesItemSalesPrintDocument title={reportTitle} data={data} sort={sort} appliedFilters={appliedFilters} />
              </PrintDocument>
            )}
          </div>
        }
      />

      <ReportFilters
        from={from}
        to={to}
        sort={sort}
        mainCategoryId={mainCategoryId}
        subCategoryId={subCategoryId}
        scope={scope}
        onFromChange={(value) => updateQuery({ from: value })}
        onToChange={(value) => updateQuery({ to: value })}
        onSortChange={(value) => updateQuery({ sort: value })}
        onMainCategoryChange={(value) => updateQuery({ mainCategoryId: value, subCategoryId: null })}
        onSubCategoryChange={(value) => updateQuery({ subCategoryId: value })}
        onScopeChange={(value) => {
          if (value === "supplied_product" || value === "material") {
            updateQuery({ scope: value, mainCategoryId: null, subCategoryId: null });
          } else {
            updateQuery({ scope: value });
          }
        }}
      />

      <main>
        {isFetching ? (
          <ReportSkeleton />
        ) : errorMessage ? (
          <ErrorSection
            errorTitle={translate("Error loading report", "خطأ في تحميل التقرير")}
            errorMessage={errorMessage}
            button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
            className="bg-white"
          />
        ) : (
          data && (
            <div className="flex flex-col gap-6">
              <KindSummaryTable data={data.byKind} />
              {showProducts && (
                <>
                  <CategoriesTable categories={data.byMainCategory} subCategories={data.bySubCategory} sort={sort} />
                  <ProductsTable data={data.products} />
                </>
              )}
              {showSupplied && (
                <MaterialsTable
                  title={translate("Supplied Products", "المنتجات الموردة")}
                  description={translate(
                    "Supplied products ranked by the selected sort on active contract review lines.",
                    "المنتجات الموردة مرتبة حسب معيار الترتيب المحدد في بنود مراجعات العقود النشطة.",
                  )}
                  nameLabel={translate("Supplied Product", "المنتج المورد")}
                  icon={Package}
                  accent="sky"
                  data={data.suppliedProducts}
                />
              )}
              {showMaterials && (
                <MaterialsTable
                  title={translate("Materials and Spare Parts", "المواد وقطع الغيار")}
                  description={translate(
                    "Warehouse materials and spare parts ranked by the selected sort on active contract review lines.",
                    "المواد وقطع الغيار مرتبة حسب معيار الترتيب المحدد في بنود مراجعات العقود النشطة.",
                  )}
                  nameLabel={translate("Material", "المادة")}
                  icon={Boxes}
                  accent="amber"
                  data={data.materials}
                />
              )}
            </div>
          )
        )}
      </main>
    </div>
  );
}
