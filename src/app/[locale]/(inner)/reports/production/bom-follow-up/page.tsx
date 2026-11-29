"use client";

import { useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Checkbox, TextInput } from "@mantine/core";
import { ClipboardList, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useDebouncedState from "@/hooks/use-debounced-state";
import reportsApi from "@/lib/api/reports";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import {
  isValidProductBomStatus,
  type ProductBomStatus,
} from "@/lib/constants/enums/product-bom-status";
import ErrorSection from "@/components/ui/sections/error";
import RefetchButton from "@/components/ui/refetch-button";
import ReportPageHeader from "@/components/ui/report-page-header";
import PaginationHandler from "@/components/ui/pagination-handler";
import SelectProductBomStatus from "@/components/global/selections/enum-based/select-product-bom-status";
import SelectProductMain from "@/components/global/selections/reference-based/select-product-main";
import ReportSkeleton from "../components/report-skeleton";
import OverviewStats from "./components/overview-stats";
import CategoryBreakdown from "./components/category-breakdown";
import DimensionsTable from "./components/dimensions-table";
import BomFollowUpEmpty from "./components/bom-follow-up-empty";

const PAGE_TITLE = {
  en: "Product BOM Follow-up",
  ar: "متابعة قوائم مواد المنتجات",
};

const PAGE_SUBTITLE = {
  en: "Track BOM readiness across manufactured product dimensions, with status stats and a filterable list.",
  ar: "متابعة جاهزية قوائم المواد عبر أبعاد المنتجات المصنّعة، مع إحصائيات الحالة وقائمة قابلة للتصفية.",
};

const PAGE_SIZE = 25;

export default function Page() {
  const { locale, translate } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const rawStatus = searchParams.get("bomStatus");
  const bomStatus = rawStatus && isValidProductBomStatus(rawStatus) ? rawStatus : null;
  const mainCategoryId = searchParams.get("mainCategoryId");
  const keywordFromUrl = searchParams.get("keyword") ?? "";
  const isStandardOnly = searchParams.get("isStandard") === "true";
  const emptyOnly = searchParams.get("emptyOnly") === "true";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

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
    // Sync URL → local input when browser navigation changes the keyword.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keywordFromUrl]);

  function updateQuery(patch: {
    bomStatus?: ProductBomStatus | null;
    mainCategoryId?: string | null;
    keyword?: string | null;
    isStandard?: boolean | null;
    emptyOnly?: boolean | null;
    page?: number | null;
  }) {
    const params = new URLSearchParams(searchParams.toString());

    if ("bomStatus" in patch) {
      if (patch.bomStatus) params.set("bomStatus", patch.bomStatus);
      else params.delete("bomStatus");
    }
    if ("mainCategoryId" in patch) {
      if (patch.mainCategoryId) params.set("mainCategoryId", patch.mainCategoryId);
      else params.delete("mainCategoryId");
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
    if ("page" in patch) {
      if (patch.page && patch.page > 1) params.set("page", String(patch.page));
      else params.delete("page");
    } else if (
      "bomStatus" in patch ||
      "mainCategoryId" in patch ||
      "keyword" in patch ||
      "isStandard" in patch ||
      "emptyOnly" in patch
    ) {
      params.delete("page");
    }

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
      keyword: keywordFromUrl.trim() || undefined,
      isStandard: isStandardOnly ? true : undefined,
      emptyOnly: emptyOnly ? true : undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [bomStatus, mainCategoryId, keywordFromUrl, isStandardOnly, emptyOnly, page],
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
    placeholderData: keepPreviousData,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";
  const pageOffset = data ? (data.dimensions.pagination.page - 1) * data.dimensions.pagination.limit : 0;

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
        title={translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
        sideElement={<RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />}
      />

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        <div className="col-span-1 md:col-span-3">
          <TextInput
            value={keyword}
            onChange={(e) => setPendingKeyword(e.currentTarget.value)}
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
          placeholder={translate("Select BOM status...", "اختر حالة قائمة المواد...")}
          clearable
          radius="md"
        />

        <SelectProductMain
          value={mainCategoryId}
          setValue={(value) => {
            const next = typeof value === "function" ? value(mainCategoryId) : value;
            updateQuery({ mainCategoryId: next });
          }}
          placeholder={translate("Select main category...", "اختر الفئة الرئيسية...")}
          clearable
          searchable
          radius="md"
        />

        <div className="col-span-1 flex flex-col gap-2 md:col-span-1">
          <Checkbox
            checked={isStandardOnly}
            onChange={(e) => updateQuery({ isStandard: e.currentTarget.checked })}
            label={translate("Standard only", "القياسي فقط")}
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
            <div className="space-y-4">
              <DimensionsTable rows={data.dimensions.data} pageOffset={pageOffset} />
              <PaginationHandler
                paginatedData={data.dimensions}
                activePage={page}
                setActivePage={(value) => {
                  const next = typeof value === "function" ? value(page) : value;
                  updateQuery({ page: next });
                }}
              />
            </div>
          </div>
        )
      ) : null}
    </div>
  );
}
