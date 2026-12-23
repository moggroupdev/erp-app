"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { getMaterialTypeLabel } from "@/lib/constants/enums/material-types";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatBaseQuantityForDisplay } from "@/lib/helpers/format-quantity";
import { resolveDisplayUnit } from "@/lib/helpers/unit-conversion";
import ErrorSection from "@/components/ui/sections/error";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import ReportPageHeader from "@/components/ui/report-page-header";
import UnitToggle from "@/components/ui/unit-toggle";
import MaterialsStockCardPrintDocument from "@/components/documents/materials/materials-stock-card-print-document";
import MaterialsStockCardLegacyPrintDocument from "@/components/documents/materials/materials-stock-card-legacy-print-document";
import ReportSkeleton from "../../components/report-skeleton";
import LedgerSourceNote from "../../components/ledger-source-note";
import StockStatusBadge from "../../components/stock-status-badge";
import DateRangeFilter from "../../../purchasing-materials/components/date-range-filter";
import ReportMaterialIdentity from "../../../purchasing-materials/components/report-material-identity";
import MaterialPicker from "../../issue-permit-history/components/material-picker";
import StockCardEntriesTable from "./stock-card-entries-table";
import StockCardLegacyEntriesTable from "../../stock-card-legacy/components/stock-card-legacy-entries-table";
import StockCardSummary from "./stock-card-summary";
import StockCardEmpty from "./stock-card-empty";

export type StockCardVariant = "inventory" | "legacy";

const VARIANTS = {
  inventory: {
    title: { en: "Material Stock Card", ar: "بطاقة مخزون المادة" },
    subtitle: {
      en: "Movement ledger for one material with receipts, issues, returns, and the running balance.",
      ar: "سجل حركة مادة واحدة يشمل الوارد والمنصرف والمرتجع والرصيد التراكمي.",
    },
    includeLegacyIssuePermits: false,
    queryKey: queryKeys.reports.materials.stockCard,
    fetchReport: reportsApi.materials.getStockCard,
    staleTime: staleTimes.reports.materialsStockCard,
    EntriesTable: StockCardEntriesTable,
    PrintDocument: MaterialsStockCardPrintDocument,
  },
  legacy: {
    title: { en: "Material Stock Card (Legacy Permits)", ar: "بطاقة مخزون المادة (أذونات الصرف المرحلية)" },
    subtitle: {
      en: "Movement ledger for one material with receipts, issues, legacy issue permits, returns, and the running balance.",
      ar: "سجل حركة مادة واحدة يشمل الوارد والمنصرف وأذونات الصرف المرحلية والمرتجع والرصيد التراكمي.",
    },
    includeLegacyIssuePermits: true,
    queryKey: queryKeys.reports.materials.stockCardLegacy,
    fetchReport: reportsApi.materials.getStockCardLegacy,
    staleTime: staleTimes.reports.materialsStockCardLegacy,
    EntriesTable: StockCardLegacyEntriesTable,
    PrintDocument: MaterialsStockCardLegacyPrintDocument,
  },
} as const;

export default function StockCardReport({ variant = "inventory" }: { variant?: StockCardVariant }) {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const config = VARIANTS[variant];
  const PAGE_TITLE = config.title;
  const PAGE_SUBTITLE = config.subtitle;
  const EntriesTable = config.EntriesTable;
  const VariantPrintDocument = config.PrintDocument;

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const materialCode = searchParams.get("materialCode");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const [displayChoice, setDisplayChoice] = useState<{ materialCode: string; unit: MaterialUnit } | null>(null);
  const displayUnit = displayChoice && displayChoice.materialCode === materialCode ? displayChoice.unit : null;
  const showPermitDetails = searchParams.get("permitDetails") === "1";
  function updateQuery(patch: {
    materialCode?: string | null;
    from?: string | null;
    to?: string | null;
    permitDetails?: string | null;
  }) {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of ["materialCode", "from", "to", "permitDetails"] as const) {
      if (!(key in patch)) continue;
      const value = patch[key];
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }

  const dateFilters = { from: from || undefined, to: to || undefined };

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: config.queryKey(materialCode ?? "", dateFilters),
    queryFn: ({ signal }) =>
      config.fetchReport({
        privateRequest,
        materialCode: materialCode!,
        ...dateFilters,
        signal,
      }),
    staleTime: config.staleTime,
    enabled: Boolean(materialCode),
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
    ? `${translate("Report", "تقرير")} - ${reportTitle} - ${data.material.title} - ${printDateSuffix}`
    : `${translate("Report", "تقرير")} - ${reportTitle} - ${printDateSuffix}`;

  const display = data
    ? resolveDisplayUnit(displayUnit, data.material.unitOfMeasurement, data.material.unitConversions)
    : null;

  const missingConversionMessage =
    data && data.summary.missingConversionCount > 0
      ? translate(
          `${data.summary.missingConversionCount} movement line${data.summary.missingConversionCount === 1 ? " is" : "s are"} excluded because the entered unit has no conversion to the base unit.`,
          `${data.summary.missingConversionCount} بند حركة مستبعد لعدم وجود تحويل من الوحدة المدخلة إلى الوحدة الأساسية.`,
        )
      : null;

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[
          { label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" },
          { label: { en: "Reports", ar: "التقارير" }, href: "/reports" },
          { label: { en: "Inventory Reports", ar: "تقارير المخزون" }, href: "/reports/materials" },
          { label: PAGE_TITLE },
        ]}
        icon={ScrollText}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          materialCode ? (
            <div className="flex items-center gap-3 sm:gap-4">
              <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
              {data && display && !isFetching && !errorMessage && (
                <PrintDocument title={printTitle} buttonType="icon" paperWidth={210} paperHeight={297}>
                  <VariantPrintDocument
                    title={reportTitle}
                    startDate={from}
                    endDate={to}
                    data={data}
                    displayUnit={display.unit}
                    factor={display.factor}
                    showPermitDetails={showPermitDetails}
                  />
                </PrintDocument>
              )}
            </div>
          ) : undefined
        }
      />

      <LedgerSourceNote
        missingConversionMessage={missingConversionMessage}
        includeLegacyIssuePermits={config.includeLegacyIssuePermits}
      />

      <MaterialPicker value={materialCode} onChange={(next) => updateQuery({ materialCode: next })} />

      <DateRangeFilter
        from={from}
        to={to}
        onFromChange={(value) => updateQuery({ from: value })}
        onToChange={(value) => updateQuery({ to: value })}
      />

      <main>
        {!materialCode ? (
          <StockCardEmpty />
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
          data &&
          display && (
            <div className="flex flex-col gap-6">
              <section className="rounded-3xl bg-white px-5 py-5 sm:px-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
                  <ReportMaterialIdentity
                    title={data.material.title}
                    code={data.material.code}
                    hint={`${getMaterialTypeLabel(data.material.materialType, locale)} · ${data.material.mainCategoryTitle} / ${data.material.subCategoryTitle}`}
                  />
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <p className="text-xs font-medium text-gray-500">{translate("Current quantity", "الرصيد الحالي")}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`text-xl font-semibold tabular-nums ${data.material.currentQuantity < 0 ? "text-clay-700" : "text-gray-900"}`}
                        >
                          {formatBaseQuantityForDisplay(data.material.currentQuantity, display.factor)}
                        </span>
                        <StockStatusBadge status={data.material.stockStatus} />
                      </div>
                    </div>
                    <UnitToggle
                      baseUnit={data.material.unitOfMeasurement}
                      unitConversions={data.material.unitConversions}
                      value={display.unit}
                      onChange={(unit) =>
                        setDisplayChoice(
                          unit === data.material.unitOfMeasurement ? null : { materialCode: data.material.code, unit },
                        )
                      }
                    >
                      {({ unit, toggleButton }) => (
                        <div className="flex items-center gap-1 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                          <span className="text-xs text-gray-500">{translate("Display unit", "وحدة العرض")}:</span>
                          <span className="font-medium">{getMaterialUnitLabel(unit, locale)}</span>
                          {toggleButton}
                        </div>
                      )}
                    </UnitToggle>
                  </div>
                </div>
              </section>

              <StockCardSummary summary={data.summary} factor={display.factor} displayUnit={display.unit} />
              <EntriesTable
                entries={data.entries}
                openingBalance={data.summary.openingBalance}
                displayUnit={display.unit}
                factor={display.factor}
                showPermitDetails={showPermitDetails}
                onShowPermitDetailsChange={
                  config.includeLegacyIssuePermits
                    ? (value) => updateQuery({ permitDetails: value ? "1" : null })
                    : undefined
                }
              />
            </div>
          )
        )}
      </main>
    </div>
  );
}
