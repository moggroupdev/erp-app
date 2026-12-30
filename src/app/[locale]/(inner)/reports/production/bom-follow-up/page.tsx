"use client";

import { useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Checkbox, TextInput } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { ClipboardList, Printer, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useDebouncedState from "@/hooks/use-debounced-state";
import useProductCategories from "@/hooks/reference/use-product-categories";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import {
  getProductBomStatusLabel,
  isValidProductBomStatus,
  type ProductBomStatus,
} from "@/lib/constants/enums/product-bom-status";
import ErrorSection from "@/components/ui/sections/error";
import RefetchButton from "@/components/ui/refetch-button";
import ReportPageHeader from "@/components/ui/report-page-header";
import SelectProductBomStatus from "@/components/global/selections/enum-based/select-product-bom-status";
import SelectProductMain from "@/components/global/selections/reference-based/select-product-main";
import SelectProductSub from "@/components/global/selections/reference-based/select-product-sub";
import ReportSkeleton from "../components/report-skeleton";
import OverviewStats from "./components/overview-stats";
import CategoryBreakdown from "./components/category-breakdown";
import DimensionsTable from "./components/dimensions-table";
import BomFollowUpEmpty from "./components/bom-follow-up-empty";
import PrintBomFollowUpModal from "./components/print-bom-follow-up-modal";
import {
  DEFAULT_BOM_FOLLOW_UP_SORT,
  getBomFollowUpSortLabel,
  parseBomFollowUpSort,
  sortBomFollowUpDimensions,
  type BomFollowUpSort,
} from "./components/sort";

const PAGE_TITLE = {
  en: "Product BOM Follow-up",
  ar: "متابعة قوائم مواد المنتجات",
};

const PAGE_SUBTITLE = {
  en: "Monitor BOM readiness across manufactured product dimensions so planning and production can act on draft, in-review, and ready work.",
  ar: "متابعة جاهزية قوائم المواد عبر مقاسات المنتجات المصنّعة، لتمكين التخطيط والإنتاج من متابعة المسودات وما قيد المراجعة وما أصبح جاهزاً.",
};

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const { helpers: categoryHelpers } = useProductCategories();
  const [printModalOpened, { open: openPrintModal, close: closePrintModal }] = useDisclosure(false);

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const rawStatus = searchParams.get("bomStatus");
  const bomStatus = rawStatus && isValidProductBomStatus(rawStatus) ? rawStatus : null;
  const mainCategoryId = searchParams.get("mainCategoryId");
  const subCategoryId = searchParams.get("subCategoryId");
  const keywordFromUrl = searchParams.get("keyword") ?? "";
  const isStandardOnly = searchParams.get("isStandard") === "true";
  const emptyOnly = searchParams.get("emptyOnly") === "true";
  const sortBy = parseBomFollowUpSort(searchParams.get("sortBy"));

  const {
    value: keyword,
    debouncedValue: debouncedKeyword,
    setPendingValue: setPendingKeyword,
    setImmediateValue: setImmediateKeyword,
  } = useDebouncedState(keywordFromUrl);

  useEffect(() => {
    if (keywordFromUrl !== keyword) {
      setImmediateKeyword(keywordFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keywordFromUrl]);

  function updateQuery(patch: {
    bomStatus?: ProductBomStatus | null;
    mainCategoryId?: string | null;
    subCategoryId?: string | null;
    keyword?: string | null;
    isStandard?: boolean | null;
    emptyOnly?: boolean | null;
    sortBy?: BomFollowUpSort | null;
  }) {
    const params = new URLSearchParams(searchParams.toString());

    if ("bomStatus" in patch) {
      if (patch.bomStatus) params.set("bomStatus", patch.bomStatus);
      else params.delete("bomStatus");
    }
    if ("mainCategoryId" in patch) {
      if (patch.mainCategoryId) params.set("mainCategoryId", patch.mainCategoryId);
      else params.delete("mainCategoryId");
      if (!("subCategoryId" in patch)) params.delete("subCategoryId");
    }
    if ("subCategoryId" in patch) {
      if (patch.subCategoryId) params.set("subCategoryId", patch.subCategoryId);
      else params.delete("subCategoryId");
    }
    if ("keyword" in patch) {
      if (patch.keyword?.trim()) params.set("keyword", patch.keyword.trim());
      else params.delete("keyword");
    }
    if ("isStandard" in patch) {
      if (patch.isStandard) params.set("isStandard", "true");
      else params.delete("isStandard");
    }
    if ("emptyOnly" in patch) {
      if (patch.emptyOnly) params.set("emptyOnly", "true");
      else params.delete("emptyOnly");
    }
    if ("sortBy" in patch) {
      if (patch.sortBy && patch.sortBy !== DEFAULT_BOM_FOLLOW_UP_SORT) params.set("sortBy", patch.sortBy);
      else params.delete("sortBy");
    }

    params.delete("page");
    params.delete("limit");

    const query = params.toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }

  useEffect(() => {
    const next = debouncedKeyword.trim();
    const current = keywordFromUrl.trim();
    if (next === current) return;
    updateQuery({ keyword: next || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKeyword]);

  const filters = useMemo(
    () => ({
      bomStatus: bomStatus || undefined,
      mainCategoryId: mainCategoryId || undefined,
      subCategoryId: subCategoryId || undefined,
      keyword: keywordFromUrl.trim() || undefined,
      isStandard: isStandardOnly ? true : undefined,
      emptyOnly: emptyOnly ? true : undefined,
    }),
    [bomStatus, mainCategoryId, subCategoryId, keywordFromUrl, isStandardOnly, emptyOnly],
  );

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.reports.production.bomFollowUp(filters),
    queryFn: ({ signal }) =>
      reportsApi.production.getBomFollowUp({
        privateRequest,
        ...filters,
        signal,
      }),
    staleTime: staleTimes.reports.productionBomFollowUp,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";
  const reportTitle = translate(PAGE_TITLE.en, PAGE_TITLE.ar);
  const printDate = new Date().toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", { dateStyle: "long" });
  const printTitle = `${translate("Report", "تقرير")} - ${reportTitle} - ${printDate}`;

  const sortedDimensions = useMemo(
    () => (data ? sortBomFollowUpDimensions(data.dimensions, sortBy, locale) : []),
    [data, sortBy, locale],
  );

  const appliedFilters = useMemo(() => {
    const items: { label: string; value: string }[] = [];

    if (bomStatus) {
      items.push({
        label: translate("BOM Status", "حالة قائمة المواد"),
        value: getProductBomStatusLabel(bomStatus, locale),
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
    if (keywordFromUrl.trim()) {
      items.push({
        label: translate("Search", "بحث"),
        value: keywordFromUrl.trim(),
      });
    }
    if (isStandardOnly) {
      items.push({
        label: translate("Standard", "نمطي"),
        value: translate("Standard only", "النمطي فقط"),
      });
    }
    if (emptyOnly) {
      items.push({
        label: translate("Empty BOMs", "قوائم فارغة"),
        value: translate("Empty BOMs only", "القوائم الفارغة فقط"),
      });
    }

    items.push({
      label: translate("Sort by", "الترتيب حسب"),
      value: getBomFollowUpSortLabel(sortBy, translate),
    });

    return items;
  }, [
    bomStatus,
    mainCategoryId,
    subCategoryId,
    keywordFromUrl,
    isStandardOnly,
    emptyOnly,
    sortBy,
    categoryHelpers,
    locale,
    translate,
  ]);

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[
          { label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" },
          { label: { en: "Reports", ar: "التقارير" }, href: "/reports" },
          { label: { en: "Production Reports", ar: "تقارير الإنتاج" }, href: "/reports/production" },
          { label: PAGE_TITLE },
        ]}
        icon={ClipboardList}
        title={reportTitle}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={
          <div className="flex items-center gap-3 sm:gap-4">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {data && !isFetching && !errorMessage && data.overview.totalDimensions > 0 && (
              <button
                type="button"
                onClick={openPrintModal}
                title={translate("Print", "طباعة")}
                aria-label={translate("Print", "طباعة")}
                className="text-gray-600 hover:text-gray-800"
              >
                <Printer size={14} />
              </button>
            )}
          </div>
        }
      />

      <section className="rounded-3xl bg-white px-5 py-5 sm:px-6">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-800">
            {translate("Filters", "عوامل التصفية")}
          </h2>
          <p className="mt-1 text-xs leading-[1.75] text-gray-500">
            {translate(
              "Narrow the report by status, category, product search, or BOM completeness.",
              "ضيّق نطاق التقرير حسب الحالة أو الفئة أو بحث المنتج أو اكتمال قائمة المواد.",
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="md:col-span-2 xl:col-span-4">
            <TextInput
              value={keyword}
              onChange={(e) => setPendingKeyword(e.currentTarget.value)}
              label={translate("Search", "بحث")}
              placeholder={translate("Search by product code or title...", "ابحث بكود المنتج أو عنوانه...")}
              leftSection={<Search size={15} />}
              radius="md"
              rightSection={
                keyword ? (
                  <button type="button" onClick={() => setImmediateKeyword("")}>
                    <X size={15} />
                  </button>
                ) : undefined
              }
            />
          </div>

          <SelectProductBomStatus
            value={bomStatus}
            setValue={(value) => {
              const next = typeof value === "function" ? value(bomStatus) : value;
              updateQuery({
                bomStatus: next && isValidProductBomStatus(next) ? next : null,
              });
            }}
            label={translate("BOM Status", "حالة قائمة المواد")}
            placeholder={translate("All statuses", "كل الحالات")}
            clearable
            radius="md"
          />

          <SelectProductMain
            value={mainCategoryId}
            setValue={(value) => {
              const next = typeof value === "function" ? value(mainCategoryId) : value;
              updateQuery({ mainCategoryId: next, subCategoryId: null });
            }}
            label={translate("Main category", "الفئة الرئيسية")}
            placeholder={translate("All main categories", "كل الفئات الرئيسية")}
            clearable
            searchable
            radius="md"
          />

          <SelectProductSub
            value={subCategoryId}
            setValue={(value) => {
              const next = typeof value === "function" ? value(subCategoryId) : value;
              updateQuery({ subCategoryId: next });
            }}
            mainCategoryScope={mainCategoryId ?? undefined}
            label={translate("Subcategory", "الفئة الفرعية")}
            placeholder={translate("All subcategories", "كل الفئات الفرعية")}
            clearable
            searchable
            radius="md"
            disabled={!mainCategoryId}
          />

          <div className="flex flex-col justify-end gap-3 pb-1">
            <Checkbox
              checked={isStandardOnly}
              onChange={(e) => updateQuery({ isStandard: e.currentTarget.checked })}
              label={translate("Standard only", "النمطي فقط")}
              radius="md"
            />
            <Checkbox
              checked={emptyOnly}
              onChange={(e) => updateQuery({ emptyOnly: e.currentTarget.checked })}
              label={translate("Empty BOMs only", "القوائم الفارغة فقط")}
              radius="md"
            />
          </div>
        </div>
      </section>

      {isFetching && !data ? (
        <ReportSkeleton />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading report", "خطأ في تحميل التقرير")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
          className="bg-white"
        />
      ) : data ? (
        data.overview.totalDimensions === 0 ? (
          <BomFollowUpEmpty />
        ) : (
          <div className="space-y-6">
            <OverviewStats overview={data.overview} />
            <CategoryBreakdown rows={data.byCategory} />
            <DimensionsTable
              rows={sortedDimensions}
              sortBy={sortBy}
              onSortChange={(next) => updateQuery({ sortBy: next })}
            />
          </div>
        )
      ) : null}

      {data && data.overview.totalDimensions > 0 ? (
        <PrintBomFollowUpModal
          opened={printModalOpened}
          close={closePrintModal}
          printTitle={printTitle}
          reportTitle={reportTitle}
          overview={data.overview}
          byCategory={data.byCategory}
          dimensions={sortedDimensions}
          appliedFilters={appliedFilters}
        />
      ) : null}
    </div>
  );
}
