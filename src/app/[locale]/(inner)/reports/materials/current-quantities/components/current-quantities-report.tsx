"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button, Select, Switch, TextInput } from "@mantine/core";
import { ArrowUpDown, Boxes, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useDebouncedState from "@/hooks/use-debounced-state";
import useMaterialCategories from "@/hooks/reference/use-material-categories";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { getMaterialTypeLabel, isValidMaterialType } from "@/lib/constants/enums/material-types";
import { getStockStatusLabel, isValidStockStatus } from "@/lib/constants/enums/derived/stock-statuses";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import NoResultsSection from "@/components/ui/sections/no-results";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import ReportPageHeader from "@/components/ui/report-page-header";
import SelectMaterialType from "@/components/global/selections/enum-based/select-material-type";
import SelectStockStatus from "@/components/global/selections/enum-based/select-stock-status";
import SelectMaterialMain from "@/components/global/selections/reference-based/select-material-main";
import SelectMaterialSub from "@/components/global/selections/reference-based/select-material-sub";
import MaterialsCurrentQuantitiesPrintDocument from "@/components/documents/materials/materials-current-quantities-print-document";
import type { PrintAppliedFilter } from "@/components/documents/components";
import ReportSkeleton from "../../components/report-skeleton";
import ReportCard from "../../components/report-card";
import LedgerSourceNote from "../../components/ledger-source-note";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import CurrentQuantitiesTable, { type DisplayUnitsByCode } from "./current-quantities-table";
import CurrentQuantitiesKpis from "./current-quantities-kpis";
import {
  CURRENT_QUANTITIES_SORT_LABELS,
  CURRENT_QUANTITIES_SORT_VALUES,
  DEFAULT_CURRENT_QUANTITIES_SORT,
  isValidCurrentQuantitiesSort,
  sortCurrentQuantities,
  type CurrentQuantitiesSort,
} from "./sort";

export type CurrentQuantitiesVariant = "inventory" | "legacy";

const VARIANTS = {
  inventory: {
    title: { en: "Current Quantities", ar: "الكميات الحالية للمواد" },
    subtitle: {
      en: "On-hand quantity of every material, built from opening stock and inventory movements.",
      ar: "الرصيد المتوفر لكل مادة، محسوباً من الرصيد الافتتاحي وحركات المخزون.",
    },
    includeLegacyIssuePermits: false,
    queryKey: queryKeys.reports.materials.currentQuantities(),
    fetchReport: reportsApi.materials.getCurrentQuantities,
    staleTime: staleTimes.reports.materialsCurrentQuantities,
    stockCardTarget: {
      path: "/reports/materials/stock-card",
      permission: PERMISSIONS.READ_MATERIAL_STOCK_CARD_REPORT,
    },
  },
  legacy: {
    title: { en: "Current Quantities (Legacy Permits)", ar: "الكميات الحالية للمواد (أذونات الصرف المرحلية)" },
    subtitle: {
      en: "On-hand quantity of every material, built from opening stock, inventory movements, and legacy issue permits.",
      ar: "الرصيد المتوفر لكل مادة، محسوباً من الرصيد الافتتاحي وحركات المخزون وأذونات الصرف المرحلية.",
    },
    includeLegacyIssuePermits: true,
    queryKey: queryKeys.reports.materials.currentQuantitiesLegacy(),
    fetchReport: reportsApi.materials.getCurrentQuantitiesLegacy,
    staleTime: staleTimes.reports.materialsCurrentQuantitiesLegacy,
    stockCardTarget: {
      path: "/reports/materials/stock-card-legacy",
      permission: PERMISSIONS.READ_MATERIAL_STOCK_CARD_LEGACY_REPORT,
    },
  },
} as const;

function resolveState(next: React.SetStateAction<string | null>, current: string | null) {
  return typeof next === "function" ? next(current) : next;
}

export default function CurrentQuantitiesReport({ variant = "inventory" }: { variant?: CurrentQuantitiesVariant }) {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const { helpers: categoryHelpers } = useMaterialCategories();
  const config = VARIANTS[variant];
  const PAGE_TITLE = config.title;
  const PAGE_SUBTITLE = config.subtitle;

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const {
    value: keyword,
    debouncedValue: debouncedKeyword,
    setPendingValue: setPendingKeyword,
    setImmediateValue: setImmediateKeyword,
  } = useDebouncedState(searchParams.get("keyword") || "");
  const [materialType, setMaterialType] = useState<string | null>(searchParams.get("materialType") || null);
  const [mainCategoryId, setMainCategoryId] = useState<string | null>(searchParams.get("mainCategoryId") || null);
  const [subCategoryId, setSubCategoryId] = useState<string | null>(searchParams.get("subCategoryId") || null);
  const [stockStatus, setStockStatus] = useState<string | null>(searchParams.get("stockStatus") || null);
  const [hideZero, setHideZero] = useState(searchParams.get("hideZero") === "1");
  const initialSort = searchParams.get("sort");
  const [sort, setSort] = useState<CurrentQuantitiesSort>(
    isValidCurrentQuantitiesSort(initialSort) ? initialSort : DEFAULT_CURRENT_QUANTITIES_SORT,
  );
  const [displayUnits, setDisplayUnits] = useState<DisplayUnitsByCode>({});

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: config.queryKey,
    queryFn: ({ signal }) => config.fetchReport({ privateRequest, signal }),
    staleTime: config.staleTime,
  });

  useEffect(() => {
    const params = removeEmptyParams({
      keyword: debouncedKeyword,
      materialType,
      mainCategoryId,
      subCategoryId,
      stockStatus,
      hideZero: hideZero ? "1" : null,
      sort: sort === DEFAULT_CURRENT_QUANTITIES_SORT ? null : sort,
    });
    const query = new URLSearchParams(params).toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }, [router, debouncedKeyword, materialType, mainCategoryId, subCategoryId, stockStatus, hideZero, sort]);

  const scopedRows = useMemo(() => {
    if (!data) return [];
    const needle = normalizeSearchText(debouncedKeyword);
    return data.rows.filter((row) => {
      if (materialType && row.materialType !== materialType) return false;
      if (mainCategoryId && row.mainCategoryId !== mainCategoryId) return false;
      if (subCategoryId && row.subCategoryId !== subCategoryId) return false;
      if (hideZero && row.currentQuantity === 0) return false;
      if (needle) {
        const haystack = normalizeSearchText(`${row.code} ${row.legacyCode ?? ""} ${row.title}`);
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [data, debouncedKeyword, materialType, mainCategoryId, subCategoryId, hideZero]);

  const filteredRows = useMemo(() => {
    const rows = stockStatus ? scopedRows.filter((row) => row.stockStatus === stockStatus) : scopedRows;
    return sortCurrentQuantities(rows, sort);
  }, [scopedRows, stockStatus, sort]);

  const hasFilters = Boolean(debouncedKeyword || materialType || mainCategoryId || subCategoryId || stockStatus || hideZero);

  function resetFilters() {
    setImmediateKeyword("");
    setMaterialType(null);
    setMainCategoryId(null);
    setSubCategoryId(null);
    setStockStatus(null);
    setHideZero(false);
  }

  function handleMainCategoryChange(next: React.SetStateAction<string | null>) {
    setMainCategoryId(resolveState(next, mainCategoryId));
    setSubCategoryId(null);
  }

  const handleDisplayUnitChange = useCallback((code: string, unit: MaterialUnit) => {
    setDisplayUnits((prev) => ({ ...prev, [code]: unit }));
  }, []);

  const appliedFilters: PrintAppliedFilter[] = [];
  if (debouncedKeyword) appliedFilters.push({ label: translate("Search", "البحث"), value: debouncedKeyword });
  if (materialType && isValidMaterialType(materialType)) {
    appliedFilters.push({ label: translate("Type", "النوع"), value: getMaterialTypeLabel(materialType, locale) });
  }
  if (mainCategoryId) {
    appliedFilters.push({
      label: translate("Main Category", "الفئة الرئيسية"),
      value: categoryHelpers.getMaterialCategoryMainById(mainCategoryId)?.title ?? mainCategoryId,
    });
  }
  if (subCategoryId) {
    appliedFilters.push({
      label: translate("Subcategory", "الفئة الفرعية"),
      value: categoryHelpers.getMaterialCategorySubById(subCategoryId)?.title ?? subCategoryId,
    });
  }
  if (stockStatus && isValidStockStatus(stockStatus)) {
    appliedFilters.push({
      label: translate("Stock status", "حالة المخزون"),
      value: getStockStatusLabel(stockStatus, locale),
    });
  }
  if (hideZero) appliedFilters.push({ label: translate("Zero stock", "الرصيد الصفري"), value: translate("Hidden", "مخفي") });
  appliedFilters.push({
    label: translate("Sort by", "ترتيب حسب"),
    value: translate(CURRENT_QUANTITIES_SORT_LABELS[sort].en, CURRENT_QUANTITIES_SORT_LABELS[sort].ar),
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";
  const reportTitle = translate(PAGE_TITLE.en, PAGE_TITLE.ar);
  const shortDate = new Date().toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", { dateStyle: "long" });
  const printTitle = `${translate("Report", "تقرير")} - ${reportTitle} - ${shortDate}`;

  const missingConversionCount = data?.missingConversionMaterialCount ?? 0;
  const missingConversionMessage =
    missingConversionCount > 0
      ? translate(
          `${missingConversionCount} material${missingConversionCount === 1 ? " has" : "s have"} movement lines excluded because the entered unit has no conversion to the base unit.`,
          `${missingConversionCount} مادة لها بنود حركة مستبعدة لعدم وجود تحويل من الوحدة المدخلة إلى الوحدة الأساسية.`,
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
        icon={Boxes}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          <div className="flex items-center gap-3 sm:gap-4">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {data && !isFetching && !errorMessage && (
              <PrintDocument title={printTitle} buttonType="icon" paperWidth={210} paperHeight={297}>
                <MaterialsCurrentQuantitiesPrintDocument
                  title={reportTitle}
                  rows={filteredRows}
                  displayUnits={displayUnits}
                  appliedFilters={appliedFilters}
                  includeLegacyIssuePermits={config.includeLegacyIssuePermits}
                />
              </PrintDocument>
            )}
          </div>
        }
      />

      <LedgerSourceNote
        missingConversionMessage={missingConversionMessage}
        includeLegacyIssuePermits={config.includeLegacyIssuePermits}
      />

      <section className="rounded-3xl bg-white px-5 py-4 sm:px-6">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
          <div className="md:col-span-4">
            <TextInput
              value={keyword}
              onChange={(e) => setPendingKeyword(e.currentTarget.value)}
              placeholder={translate("Enter material code or name", "أدخل كود المادة أو اسمها")}
              leftSection={<Search size={15} />}
              radius="md"
              rightSection={
                keyword ? (
                  <button
                    type="button"
                    onClick={() => setImmediateKeyword("")}
                    aria-label={translate("Clear search", "مسح البحث")}
                  >
                    <X size={15} />
                  </button>
                ) : undefined
              }
            />
          </div>
          <SelectMaterialType
            value={materialType}
            setValue={setMaterialType}
            placeholder={translate("Select material type", "اختر نوع المادة")}
            clearable
            radius="md"
          />
          <SelectMaterialMain
            value={mainCategoryId}
            setValue={handleMainCategoryChange}
            placeholder={translate("Select main category", "اختر الفئة الرئيسية")}
            clearable
            searchable
            radius="md"
          />
          <SelectMaterialSub
            value={subCategoryId}
            setValue={setSubCategoryId}
            mainCategoryScope={mainCategoryId ?? undefined}
            placeholder={translate("Select subcategory", "اختر الفئة الفرعية")}
            clearable
            searchable
            radius="md"
          />
          <SelectStockStatus
            value={stockStatus}
            setValue={setStockStatus}
            placeholder={translate("Select stock status", "اختر حالة المخزون")}
            clearable
            radius="md"
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Switch
            checked={hideZero}
            onChange={(e) => setHideZero(e.currentTarget.checked)}
            label={translate("Hide zero-stock materials", "إخفاء المواد ذات الرصيد الصفري")}
            color="haze"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={sort}
              onChange={(value) => {
                if (isValidCurrentQuantitiesSort(value)) setSort(value);
              }}
              aria-label={translate("Sort by", "ترتيب حسب")}
              leftSection={<ArrowUpDown size={14} />}
              data={CURRENT_QUANTITIES_SORT_VALUES.map((value) => ({
                value,
                label: translate(CURRENT_QUANTITIES_SORT_LABELS[value].en, CURRENT_QUANTITIES_SORT_LABELS[value].ar),
              }))}
              allowDeselect={false}
              radius="md"
              w={240}
            />
            {hasFilters ? (
              <Button variant="subtle" color="gray" size="xs" onClick={resetFilters}>
                {translate("Clear filters", "مسح الفلاتر")}
              </Button>
            ) : null}
          </div>
        </div>
      </section>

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
          <EmptySection useDefaultImg message={translate("No materials found", "لا توجد مواد")} />
        ) : data && filteredRows.length === 0 ? (
          <div className="flex flex-col gap-6">
            <CurrentQuantitiesKpis rows={scopedRows} activeStatus={stockStatus} onStatusChange={setStockStatus} />
            <NoResultsSection
              keyword={debouncedKeyword || translate("selected filters", "الفلاتر المحددة")}
              button={{ text: translate("View All", "عرض الكل"), onClick: resetFilters }}
            />
          </div>
        ) : data ? (
          <div className="flex flex-col gap-6">
            <CurrentQuantitiesKpis rows={scopedRows} activeStatus={stockStatus} onStatusChange={setStockStatus} />
            <ReportCard
              title={translate("Materials on hand", "المواد المتوفرة")}
              description={translate("Select a material to open its stock card.", "اختر مادة لفتح بطاقة مخزونها.")}
              icon={Boxes}
              accent="sky"
            >
              <CurrentQuantitiesTable
                rows={filteredRows}
                displayUnits={displayUnits}
                onDisplayUnitChange={handleDisplayUnitChange}
                stockCardTarget={config.stockCardTarget}
              />
            </ReportCard>
          </div>
        ) : null}
      </main>
    </div>
  );
}
