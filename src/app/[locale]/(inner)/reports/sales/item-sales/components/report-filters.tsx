"use client";

import { Select } from "@mantine/core";
import DatePickerInput from "@/components/ui/date-picker-input";
import SelectProductMain from "@/components/global/selections/reference-based/select-product-main";
import SelectProductSub from "@/components/global/selections/reference-based/select-product-sub";
import {
  SALES_CONTRACTS_SUMMARY_SORT_VALUES,
  getSalesContractsSummarySortLabel,
  type SalesContractsSummarySort,
} from "@/lib/constants/enums/derived/sales-contracts-summary-sort";
import {
  SALES_ITEM_SALES_SCOPE_VALUES,
  getSalesItemSalesScopeLabel,
  type SalesItemSalesScope,
} from "@/lib/constants/enums/derived/sales-item-sales-scope";
import { useI18n } from "@/lib/i18n/hooks";

export default function ReportFilters({
  from,
  to,
  sort,
  mainCategoryId,
  subCategoryId,
  scope,
  onFromChange,
  onToChange,
  onSortChange,
  onMainCategoryChange,
  onSubCategoryChange,
  onScopeChange,
}: {
  from: string | null;
  to: string | null;
  sort: SalesContractsSummarySort;
  mainCategoryId: string | null;
  subCategoryId: string | null;
  scope: SalesItemSalesScope;
  onFromChange: (value: string | null) => void;
  onToChange: (value: string | null) => void;
  onSortChange: (value: SalesContractsSummarySort) => void;
  onMainCategoryChange: (value: string | null) => void;
  onSubCategoryChange: (value: string | null) => void;
  onScopeChange: (value: SalesItemSalesScope) => void;
}) {
  const { locale, translate } = useI18n();
  const categoryFiltersEnabled = scope === "all" || scope === "product";

  return (
    <section className="rounded-3xl bg-white px-5 py-4 sm:px-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DatePickerInput
          value={from}
          onChange={onFromChange}
          label={translate("From", "من")}
          placeholder={translate("Select start date", "اختر تاريخ البداية")}
          clearable
          maxDate={to ?? undefined}
        />
        <DatePickerInput
          value={to}
          onChange={onToChange}
          label={translate("To", "إلى")}
          placeholder={translate("Select end date", "اختر تاريخ النهاية")}
          clearable
          minDate={from ?? undefined}
        />
        <Select
          value={sort}
          onChange={(value) => {
            if (value && SALES_CONTRACTS_SUMMARY_SORT_VALUES.includes(value as SalesContractsSummarySort)) {
              onSortChange(value as SalesContractsSummarySort);
            }
          }}
          label={translate("Sort rankings by", "ترتيب القوائم حسب")}
          data={SALES_CONTRACTS_SUMMARY_SORT_VALUES.map((value) => ({
            value,
            label: getSalesContractsSummarySortLabel(value, translate),
          }))}
          allowDeselect={false}
          radius="md"
        />
        <Select
          value={scope}
          onChange={(value) => {
            if (value && SALES_ITEM_SALES_SCOPE_VALUES.includes(value as SalesItemSalesScope)) {
              onScopeChange(value as SalesItemSalesScope);
            }
          }}
          label={translate("Item kind", "نوع الصنف")}
          data={SALES_ITEM_SALES_SCOPE_VALUES.map((value) => ({
            value,
            label: getSalesItemSalesScopeLabel(value, locale),
          }))}
          allowDeselect={false}
          radius="md"
        />
        <SelectProductMain
          value={mainCategoryId}
          setValue={(value) => {
            const next = typeof value === "function" ? value(mainCategoryId) : value;
            onMainCategoryChange(next);
          }}
          label={translate("Main category", "الفئة الرئيسية")}
          placeholder={translate("All main categories", "كل الفئات الرئيسية")}
          clearable
          searchable
          radius="md"
          disabled={!categoryFiltersEnabled}
        />
        <SelectProductSub
          value={subCategoryId}
          setValue={(value) => {
            const next = typeof value === "function" ? value(subCategoryId) : value;
            onSubCategoryChange(next);
          }}
          mainCategoryScope={mainCategoryId ?? undefined}
          label={translate("Subcategory", "الفئة الفرعية")}
          placeholder={translate("All subcategories", "كل الفئات الفرعية")}
          clearable
          searchable
          radius="md"
          disabled={!categoryFiltersEnabled || !mainCategoryId}
        />
      </div>
    </section>
  );
}
