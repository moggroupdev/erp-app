"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import {
  getMaterialPurchaseRequisitionRequestingPartyLabel,
  isValidProductionSubDepartment,
} from "@/lib/constants/enums/production-sub-departments";
import { formatDate } from "@/lib/helpers/date-formaters";
import { ClipboardList } from "lucide-react";
import ErrorSection from "@/components/ui/sections/error";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import ReportPageHeader from "@/components/ui/report-page-header";
import PurchasingMaterialsRequisitionFollowUpPrintDocument from "@/components/documents/procurement/reports/purchasing-materials-requisition-follow-up-print-document";
import ReportSkeleton from "../components/report-skeleton";
import DateRangeFilter from "../components/date-range-filter";
import DepartmentPicker from "./components/department-picker";
import RequisitionFollowUpEmpty from "./components/requisition-follow-up-empty";
import RequisitionFollowUpTable from "./components/requisition-follow-up-table";

const PAGE_TITLE = {
  en: "Purchase Requisition Follow-up",
  ar: "متابعة طلبات الشراء",
};

const PAGE_SUBTITLE = {
  en: "Track approved purchase requisition lines by requesting party: requested, ordered on POs, and received quantities with values.",
  ar: "متابعة بنود طلبات الشراء المعتمدة حسب جهة الطلب: الكميات المطلوبة والمطلوبة في أوامر التوريد والمستلمة مع القيم.",
};

function getCurrentMonthDateRange() {
  return {
    from: dayjs().startOf("month").format("YYYY-MM-DD"),
    to: dayjs().endOf("month").format("YYYY-MM-DD"),
  };
}

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const forStock = searchParams.get("forStock") === "true" || searchParams.get("forStock") === "1";
  const rawDepartment = searchParams.get("productionSubDepartment");
  const productionSubDepartment =
    !forStock && rawDepartment && isValidProductionSubDepartment(rawDepartment) ? rawDepartment : null;
  const hasRequestingParty = forStock || Boolean(productionSubDepartment);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  function updateQuery(patch: {
    forStock?: boolean | null;
    productionSubDepartment?: string | null;
    from?: string | null;
    to?: string | null;
  }) {
    const params = new URLSearchParams(searchParams.toString());

    if ("forStock" in patch) {
      if (patch.forStock) params.set("forStock", "true");
      else params.delete("forStock");
    }
    if ("productionSubDepartment" in patch) {
      if (patch.productionSubDepartment) params.set("productionSubDepartment", patch.productionSubDepartment);
      else params.delete("productionSubDepartment");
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

  // Default to the current calendar month when a requesting party is selected and no dates are in the URL.
  useEffect(() => {
    if (!hasRequestingParty) return;
    if (searchParams.has("from") || searchParams.has("to")) return;

    const range = getCurrentMonthDateRange();
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", range.from);
    params.set("to", range.to);
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [hasRequestingParty, searchParams, router]);

  const filters = {
    from: from || undefined,
    to: to || undefined,
  };

  const followUpKey = forStock ? "stock" : (productionSubDepartment ?? "");

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.reports.purchasingMaterials.requisitionFollowUp(followUpKey, filters),
    queryFn: ({ signal }) =>
      reportsApi.purchasingMaterials.getRequisitionFollowUp({
        privateRequest,
        forStock: forStock || undefined,
        productionSubDepartment: productionSubDepartment || undefined,
        ...filters,
        signal,
      }),
    staleTime: staleTimes.reports.purchasingMaterialsRequisitionFollowUp,
    enabled: hasRequestingParty,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";
  const reportTitle = translate(PAGE_TITLE.en, PAGE_TITLE.ar);
  const printDate = new Date().toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", { dateStyle: "long" });
  const departmentLabel = hasRequestingParty
    ? getMaterialPurchaseRequisitionRequestingPartyLabel(forStock, productionSubDepartment, locale)
    : null;
  const printDateSuffix =
    from && to
      ? translate(
          `from ${formatDate(from, locale)} to ${formatDate(to, locale)}`,
          `من ${formatDate(from, locale)} إلى ${formatDate(to, locale)}`,
        )
      : printDate;
  const printTitle = departmentLabel
    ? `${translate("Report", "تقرير")} - ${reportTitle} - ${departmentLabel} - ${printDateSuffix}`
    : `${translate("Report", "تقرير")} - ${reportTitle} - ${printDateSuffix}`;

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[
          { label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" },
          { label: { en: "Reports", ar: "التقارير" }, href: "/reports" },
          { label: { en: "Purchases", ar: "المشتريات" }, href: "/reports/purchasing-materials" },
          { label: PAGE_TITLE },
        ]}
        icon={ClipboardList}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          hasRequestingParty ? (
            <div className="flex items-center gap-3 sm:gap-4">
              <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
              {data && !isFetching && !errorMessage && (
                <PrintDocument title={printTitle} buttonType="icon" paperWidth={297} paperHeight={210}>
                  <PurchasingMaterialsRequisitionFollowUpPrintDocument
                    title={reportTitle}
                    productionSubDepartmentLabel={departmentLabel!}
                    startDate={from}
                    endDate={to}
                    items={data.items}
                    totals={data.totals}
                    missingPriceCount={data.missingPriceCount}
                  />
                </PrintDocument>
              )}
            </div>
          ) : undefined
        }
      />

      <DepartmentPicker
        value={{ forStock, productionSubDepartment }}
        onChange={(next) => {
          if (!next.forStock && !next.productionSubDepartment) {
            updateQuery({ forStock: null, productionSubDepartment: null });
            return;
          }

          const range = getCurrentMonthDateRange();
          updateQuery({
            forStock: next.forStock || null,
            productionSubDepartment: next.productionSubDepartment,
            ...(!searchParams.has("from") && !searchParams.has("to")
              ? { from: range.from, to: range.to }
              : {}),
          });
        }}
      />

      {hasRequestingParty ? (
        <DateRangeFilter
          from={from}
          to={to}
          onFromChange={(value) => updateQuery({ from: value })}
          onToChange={(value) => updateQuery({ to: value })}
        />
      ) : null}

      {!hasRequestingParty ? (
        <RequisitionFollowUpEmpty />
      ) : isFetching && !data ? (
        <ReportSkeleton />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading report", "خطأ في تحميل التقرير")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : data ? (
        <RequisitionFollowUpTable
          items={data.items}
          totals={data.totals}
          missingPriceCount={data.missingPriceCount}
        />
      ) : null}
    </div>
  );
}
