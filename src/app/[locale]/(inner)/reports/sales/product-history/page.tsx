"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDate } from "@/lib/helpers/date-formaters";
import ErrorSection from "@/components/ui/sections/error";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import ReportPageHeader from "@/components/ui/report-page-header";
import SalesProductHistoryPrintDocument from "@/components/documents/sales/sales-product-history-print-document";
import ReportSkeleton from "../components/report-skeleton";
import ProductPicker from "./components/product-picker";
import DateRangeFilter from "./components/date-range-filter";
import ProductHistoryEmpty from "./components/product-history-empty";
import ProductIdentity from "./components/product-identity";
import OverviewStats from "./components/overview-stats";
import EntriesTable from "./components/entries-table";

const PAGE_TITLE = {
  en: "Product Sales History",
  ar: "تاريخ مبيعات المنتج",
};

const PAGE_SUBTITLE = {
  en: "Contract review sales lines and totals for one selected MOG product by created date.",
  ar: "بنود مبيعات مراجعات العقود والإجماليات لمنتج موج محدد حسب تاريخ الإنشاء.",
};

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const productCode = searchParams.get("productCode");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  function updateQuery(patch: { productCode?: string | null; from?: string | null; to?: string | null }) {
    const params = new URLSearchParams(searchParams.toString());

    if ("productCode" in patch) {
      if (patch.productCode) params.set("productCode", patch.productCode);
      else params.delete("productCode");
    }
    if ("from" in patch) {
      if (patch.from) params.set("from", patch.from);
      else params.delete("from");
    }
    if ("to" in patch) {
      if (patch.to) params.set("to", patch.to);
      else params.delete("to");
    }

    const query = params.toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }

  const dateFilters = {
    from: from || undefined,
    to: to || undefined,
  };

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.reports.sales.productHistory(productCode ?? "", dateFilters),
    queryFn: ({ signal }) =>
      reportsApi.sales.getProductHistory({
        privateRequest,
        productCode: productCode!,
        ...dateFilters,
        signal,
      }),
    staleTime: staleTimes.reports.salesProductHistory,
    enabled: Boolean(productCode),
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
  const printTitle = data
    ? `${translate("Report", "تقرير")} - ${reportTitle} - ${data.product.title} - ${printDateSuffix}`
    : `${translate("Report", "تقرير")} - ${reportTitle} - ${printDateSuffix}`;

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[
          { label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" },
          { label: { en: "Reports", ar: "التقارير" }, href: "/reports" },
          { label: { en: "Sales Reports", ar: "تقارير المبيعات" }, href: "/reports/sales" },
          { label: PAGE_TITLE },
        ]}
        icon={History}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          productCode ? (
            <div className="flex items-center gap-3 sm:gap-4">
              <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
              {data && !isFetching && !errorMessage && (
                <PrintDocument title={printTitle} buttonType="icon" paperWidth={210} paperHeight={297}>
                  <SalesProductHistoryPrintDocument
                    title={reportTitle}
                    data={data}
                    startDate={from}
                    endDate={to}
                  />
                </PrintDocument>
              )}
            </div>
          ) : undefined
        }
      />

      <ProductPicker value={productCode} onChange={(next) => updateQuery({ productCode: next })} />

      <DateRangeFilter
        from={from}
        to={to}
        onFromChange={(value) => updateQuery({ from: value })}
        onToChange={(value) => updateQuery({ to: value })}
      />

      <main>
        {!productCode ? (
          <ProductHistoryEmpty />
        ) : isFetching ? (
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
              <ProductIdentity
                title={data.product.title}
                code={data.product.code}
                sourceType={data.product.sourceType}
              />
              <OverviewStats overview={data.overview} />
              <EntriesTable data={data.entries} />
            </div>
          )
        )}
      </main>
    </div>
  );
}
