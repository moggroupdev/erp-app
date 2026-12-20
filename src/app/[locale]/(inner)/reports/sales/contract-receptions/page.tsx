"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDate } from "@/lib/helpers/date-formaters";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import ReportPageHeader from "@/components/ui/report-page-header";
import SalesContractReceptionsPrintDocument from "@/components/documents/sales/sales-contract-receptions-print-document";
import ReportFilters from "./components/report-filters";
import ReceptionsMatrixTable from "./components/receptions-matrix-table";
import ReportNotes from "./components/report-notes";
import ReportSkeleton from "./components/report-skeleton";

const PAGE_TITLE = {
  en: "Contract Review Follow-up",
  ar: "متابعة مراجعات العقود",
};

const PAGE_SUBTITLE = {
  en: "Ordered and customer-received quantities for each contract review by created date, grouped by product, supplied-product, and materials and spare parts categories.",
  ar: "الكميات المطلوبة والمستلمة من العميل لكل مراجعة عقد حسب تاريخ الإنشاء، مجمّعة حسب فئات المنتجات والمنتجات الموردة والمواد وقطع الغيار.",
};

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const from = searchParams.get("from");
  const to = searchParams.get("to");

  function updateQuery(patch: { from?: string | null; to?: string | null }) {
    const params = new URLSearchParams(searchParams.toString());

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

  const filters = {
    from: from || undefined,
    to: to || undefined,
  };

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.reports.sales.contractReceptions(filters),
    queryFn: ({ signal }) => reportsApi.sales.getContractReceptions({ privateRequest, ...filters, signal }),
    staleTime: staleTimes.reports.salesContractReceptions,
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
        icon={ClipboardList}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          <div className="flex items-center gap-3 sm:gap-4">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {data && !isFetching && !errorMessage && data.rows.length > 0 && (
              <PrintDocument title={printTitle} buttonType="icon" paperWidth={420} paperHeight={297}>
                <SalesContractReceptionsPrintDocument title={reportTitle} data={data} from={from} to={to} />
              </PrintDocument>
            )}
          </div>
        }
      />

      <ReportFilters
        from={from}
        to={to}
        onFromChange={(value) => updateQuery({ from: value })}
        onToChange={(value) => updateQuery({ to: value })}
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
        ) : data && data.rows.length === 0 ? (
          <EmptySection
            useDefaultImg
            message={translate("No contract reviews in this range.", "لا توجد مراجعات عقود في هذا النطاق.")}
            className="bg-white"
          />
        ) : (
          data && (
            <div className="flex flex-col gap-6">
              <ReceptionsMatrixTable data={data} title={reportTitle} />
              <ReportNotes />
            </div>
          )
        )}
      </main>
    </div>
  );
}
