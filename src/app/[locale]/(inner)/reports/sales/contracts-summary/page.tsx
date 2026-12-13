"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BadgeDollarSign } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import {
  SALES_CONTRACTS_SUMMARY_SORT_DEFAULT,
  resolveSalesContractsSummarySort,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import { formatDate } from "@/lib/helpers/date-formaters";
import ErrorSection from "@/components/ui/sections/error";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import ReportPageHeader from "@/components/ui/report-page-header";
import SalesContractsSummaryPrintDocument from "@/components/documents/sales/sales-contracts-summary-print-document";
import OverviewStats from "./components/overview-stats";
import ReportSkeleton from "../components/report-skeleton";
import ReportFilters from "./components/report-filters";
import MonthlyChart from "./components/monthly-chart";
import OriginTable from "./components/origin-table";
import LineKindTable from "./components/line-kind-table";
import TopCustomersTable from "./components/top-customers-table";
import TopProductsTable from "./components/top-products-table";
import TopSuppliedProductsTable from "./components/top-supplied-products-table";
import TopMaterialsTable from "./components/top-materials-table";

const PAGE_TITLE = {
  en: "Contract Reviews Summary",
  ar: "ملخص مراجعات العقود",
};

const PAGE_SUBTITLE = {
  en: "Status and money totals, monthly trend, origin mix, and top customers across contract reviews by created date.",
  ar: "إجماليات الحالة والمبالغ والاتجاه الشهري ومزيج الأصل وأعلى العملاء عبر مراجعات العقود حسب تاريخ الإنشاء.",
};

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const sort = resolveSalesContractsSummarySort(searchParams.get("sort"));

  function updateQuery(patch: { from?: string | null; to?: string | null; sort?: SalesContractsSummarySort | null }) {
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

    const query = params.toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }

  const filters = {
    from: from || undefined,
    to: to || undefined,
    sort,
  };

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.reports.sales.contractsSummary(filters),
    queryFn: ({ signal }) => reportsApi.sales.getContractsSummary({ privateRequest, ...filters, signal }),
    staleTime: staleTimes.reports.salesContractsSummary,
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

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[
          { label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" },
          { label: { en: "Reports", ar: "التقارير" }, href: "/reports" },
          { label: { en: "Sales Reports", ar: "تقارير المبيعات" }, href: "/reports/sales" },
          { label: PAGE_TITLE },
        ]}
        icon={BadgeDollarSign}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          <div className="flex items-center gap-3 sm:gap-4">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {data && !isFetching && !errorMessage && (
              <PrintDocument title={printTitle} buttonType="icon" paperWidth={210} paperHeight={297}>
                <SalesContractsSummaryPrintDocument title={reportTitle} data={data} sort={sort} />
              </PrintDocument>
            )}
          </div>
        }
      />

      <ReportFilters
        from={from}
        to={to}
        sort={sort}
        onFromChange={(value) => updateQuery({ from: value })}
        onToChange={(value) => updateQuery({ to: value })}
        onSortChange={(value) => updateQuery({ sort: value })}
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
              <OverviewStats overview={data.overview} />
              <MonthlyChart data={data.byMonth} />
              <OriginTable data={data.byOrigin} />
              <LineKindTable data={data.byLineKind} />
              <TopCustomersTable data={data.topCustomers} />
              <TopProductsTable data={data.topProducts} />
              <TopSuppliedProductsTable data={data.topSuppliedProducts} />
              <TopMaterialsTable data={data.topMaterials} />
            </div>
          )
        )}
      </main>
    </div>
  );
}
