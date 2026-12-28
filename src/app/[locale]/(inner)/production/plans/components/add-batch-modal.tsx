"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Checkbox, CloseButton, NumberInput, Table, TextInput } from "@mantine/core";
import { Search } from "lucide-react";
import DataSelect from "@/components/ui/data-select";
import DatePickerInput from "@/components/ui/date-picker-input";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import LoadingSection from "@/components/ui/sections/loading";
import NoResultsSection from "@/components/ui/sections/no-results";
import useDebouncedState from "@/hooks/use-debounced-state";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { getMaterialUnitLabel, type MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import { staleTimes } from "@/lib/constants/stale-times";
import { dateOnlyToTwoPmIso } from "@/lib/helpers/datetime-picker";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type { ProductionPlanEligible } from "@/types/production-plan";

type EligibleUnit = ProductionPlanEligible["units"][number];
type EligibleMaterial = ProductionPlanEligible["materials"][number];

// `!` is needed because Mantine's unlayered cell padding overrides Tailwind utilities.
const TABLE_CLASS_NAME = "w-full table-fixed text-xs [&_td]:align-top [&_th]:py-1.5! [&_th]:text-xs";
// Spreadsheet-style cell: the input has no border, the whole cell is tinted on focus.
const INPUT_CELL_CLASS_NAME = "cursor-text transition-colors focus-within:bg-teal-50/60";
const CELL_INPUT_STYLES = {
  input: { minHeight: 0, height: "auto", padding: 0, border: 0, fontSize: "inherit", lineHeight: "inherit" },
} as const;

type ProductGroup = {
  contractItemId: string;
  contractItemTitle: string | null;
  productDimension: EligibleUnit["productDimension"];
  productCode: string;
  productTitle: string;
  units: EligibleUnit[];
  allUnits: EligibleUnit[];
  unitsFiltered: boolean;
};

type ProductCategoryGroup = {
  categoryId: string;
  categoryTitle: string;
  categoryLegacyCode: string;
  products: ProductGroup[];
};

type MaterialCategoryGroup = {
  categoryId: string;
  categoryTitle: string;
  categoryLegacyCode: string;
  lines: EligibleMaterial[];
};

type CategoryTotal = {
  categoryId: string;
  categoryTitle: string;
  quantityLabel: string;
};

function sortByLegacyCode<T extends { categoryLegacyCode: string; categoryTitle: string }>(groups: T[]) {
  return groups.sort(
    (a, b) => a.categoryLegacyCode.localeCompare(b.categoryLegacyCode) || a.categoryTitle.localeCompare(b.categoryTitle),
  );
}

function groupUnits(units: EligibleUnit[]): ProductCategoryGroup[] {
  const categories = new Map<string, ProductCategoryGroup>();
  for (const unit of units) {
    let category = categories.get(unit.categoryId);
    if (!category) {
      category = {
        categoryId: unit.categoryId,
        categoryTitle: unit.categoryTitle,
        categoryLegacyCode: unit.categoryLegacyCode,
        products: [],
      };
      categories.set(unit.categoryId, category);
    }
    let product = category.products.find((line) => line.contractItemId === unit.contractItemId);
    if (!product) {
      product = {
        contractItemId: unit.contractItemId,
        contractItemTitle: unit.contractItemTitle,
        productDimension: unit.productDimension,
        productCode: unit.productCode,
        productTitle: unit.productTitle,
        units: [],
        allUnits: [],
        unitsFiltered: false,
      };
      category.products.push(product);
    }
    product.units.push(unit);
  }

  return sortByLegacyCode([...categories.values()]).map((category) => ({
    ...category,
    products: category.products
      .sort((a, b) => a.productTitle.localeCompare(b.productTitle) || a.productCode.localeCompare(b.productCode))
      .map((product) => ({
        ...product,
        units: [...product.units].sort((a, b) => a.serialNumber.localeCompare(b.serialNumber)),
        allUnits: [...product.units].sort((a, b) => a.serialNumber.localeCompare(b.serialNumber)),
      })),
  }));
}

function groupMaterials(lines: EligibleMaterial[]): MaterialCategoryGroup[] {
  const categories = new Map<string, MaterialCategoryGroup>();
  for (const line of lines) {
    let category = categories.get(line.categoryId);
    if (!category) {
      category = {
        categoryId: line.categoryId,
        categoryTitle: line.categoryTitle,
        categoryLegacyCode: line.categoryLegacyCode,
        lines: [],
      };
      categories.set(line.categoryId, category);
    }
    category.lines.push(line);
  }

  return sortByLegacyCode([...categories.values()]).map((category) => ({
    ...category,
    lines: [...category.lines].sort(
      (a, b) => a.materialTitle.localeCompare(b.materialTitle) || a.materialCode.localeCompare(b.materialCode),
    ),
  }));
}

function formatMaterialParts(parts: Map<MaterialUnit, number>, locale: Locale) {
  const entries = [...parts.entries()].filter(([, quantity]) => quantity !== 0).sort((a, b) => a[0].localeCompare(b[0]));
  if (entries.length === 0) return formatQuantity(0);
  return entries.map(([unit, quantity]) => `${formatQuantity(quantity)} ${getMaterialUnitLabel(unit, locale)}`).join(", ");
}

function selectableUnitIds(units: EligibleUnit[]) {
  return units.filter((unit) => !unit.alreadyPlanned).map((unit) => unit.id);
}

function haystackIncludes(query: string, values: Array<string | null | undefined>) {
  return values.map(normalizeSearchText).join(" ").includes(query);
}

function filterProductGroups(groups: ProductCategoryGroup[], query: string): ProductCategoryGroup[] {
  if (!query) return groups;
  return groups
    .map((category) => ({
      ...category,
      products: category.products.flatMap((product) => {
        const lineMatches = haystackIncludes(query, [
          product.contractItemTitle,
          product.productTitle,
          product.productCode,
          category.categoryTitle,
        ]);
        if (lineMatches) return [{ ...product, units: product.allUnits, unitsFiltered: false }];
        const matchedUnits = product.allUnits.filter((unit) => normalizeSearchText(unit.serialNumber).includes(query));
        if (matchedUnits.length === 0) return [];
        return [{ ...product, units: matchedUnits, unitsFiltered: matchedUnits.length !== product.allUnits.length }];
      }),
    }))
    .filter((category) => category.products.length > 0);
}

function filterMaterialGroups(groups: MaterialCategoryGroup[], query: string): MaterialCategoryGroup[] {
  if (!query) return groups;
  return groups
    .map((category) => ({
      ...category,
      lines: category.lines.filter((line) =>
        haystackIncludes(query, [line.contractItemTitle, line.materialTitle, line.materialCode, category.categoryTitle]),
      ),
    }))
    .filter((category) => category.lines.length > 0);
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-gray-100 py-1.5 last:border-b-0">
      <span className="text-gray-500">{label}</span>
      <span className="text-end font-medium text-gray-900">{value}</span>
    </div>
  );
}

export default function AddBatchModal({
  opened,
  department,
  onClose,
}: {
  opened: boolean;
  department: ProductionSubDepartment;
  onClose: () => void;
}) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const { debouncedValue: keyword, setPendingValue: setKeyword } = useDebouncedState("");
  const [contractId, setContractId] = useState<string | null>(null);
  const [deliveryDate, setDeliveryDate] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [selectedUnits, setSelectedUnits] = useState<Set<string>>(new Set());
  const [materialQty, setMaterialQty] = useState<Record<string, number | "">>({});
  const [step, setStep] = useState<"select" | "confirm">("select");
  const [itemSearch, setItemSearch] = useState("");
  const [error, setError] = useState("");

  const contractsQuery = useQuery({
    queryKey: queryKeys.productionPlans.contracts(keyword.trim()),
    queryFn: ({ signal }) => productionPlansApi.lookupContracts({ privateRequest, keyword: keyword.trim(), signal }),
    enabled: opened,
    staleTime: staleTimes.productionPlans,
  });

  const eligibleQuery = useQuery({
    queryKey: queryKeys.productionPlans.eligible(department, contractId ?? ""),
    queryFn: ({ signal }) => productionPlansApi.getEligible({ privateRequest, department, contractId: contractId!, signal }),
    enabled: opened && !!contractId,
    staleTime: staleTimes.productionPlans,
  });

  useEffect(() => {
    if (!opened) {
      setContractId(null);
      setDeliveryDate(null);
      setNotes("");
      setSelectedUnits(new Set());
      setMaterialQty({});
      setStep("select");
      setItemSearch("");
      setError("");
    }
  }, [opened]);

  useEffect(() => {
    setStep("select");
    setItemSearch("");
    setError("");
  }, [contractId]);

  useEffect(() => {
    const eligible = eligibleQuery.data;
    if (!eligible) return;
    setSelectedUnits(new Set());
    setMaterialQty({});
  }, [eligibleQuery.data]);

  const contractOptions = useMemo(
    () =>
      (contractsQuery.data ?? []).map((contract) => ({
        value: contract.id,
        label: `${contract.reviewNumber} - ${contract.customerName}`,
      })),
    [contractsQuery.data],
  );

  const productGroups = useMemo(() => groupUnits(eligibleQuery.data?.units ?? []), [eligibleQuery.data]);
  const materialGroups = useMemo(() => groupMaterials(eligibleQuery.data?.materials ?? []), [eligibleQuery.data]);
  const normalizedItemQuery = normalizeSearchText(itemSearch);
  const isSearchingItems = normalizedItemQuery.length > 0;
  const visibleProductGroups = useMemo(
    () => filterProductGroups(productGroups, normalizedItemQuery),
    [normalizedItemQuery, productGroups],
  );
  const visibleMaterialGroups = useMemo(
    () => filterMaterialGroups(materialGroups, normalizedItemQuery),
    [materialGroups, normalizedItemQuery],
  );
  const visibleResultCount =
    visibleProductGroups.reduce((sum, category) => sum + category.products.length, 0) +
    visibleMaterialGroups.reduce((sum, category) => sum + category.lines.length, 0);
  const hasEligibleItems = productGroups.length > 0 || materialGroups.length > 0;

  const selectedUnitCount = useMemo(() => {
    const units = eligibleQuery.data?.units ?? [];
    return units.filter((unit) => !unit.alreadyPlanned && selectedUnits.has(unit.id)).length;
  }, [eligibleQuery.data, selectedUnits]);

  const selectedMaterialLines = useMemo(() => {
    return (eligibleQuery.data?.materials ?? []).filter((line) => Number(materialQty[line.contractItemId] || 0) > 0);
  }, [eligibleQuery.data, materialQty]);

  const productCategoryTotals = useMemo<CategoryTotal[]>(() => {
    const totals = new Map<string, { categoryTitle: string; categoryLegacyCode: string; quantity: number }>();
    for (const unit of eligibleQuery.data?.units ?? []) {
      if (unit.alreadyPlanned || !selectedUnits.has(unit.id)) continue;
      const current = totals.get(unit.categoryId);
      if (current) current.quantity += 1;
      else {
        totals.set(unit.categoryId, {
          categoryTitle: unit.categoryTitle,
          categoryLegacyCode: unit.categoryLegacyCode,
          quantity: 1,
        });
      }
    }
    return sortByLegacyCode(
      [...totals.entries()].map(([categoryId, row]) => ({
        categoryId,
        categoryTitle: row.categoryTitle,
        categoryLegacyCode: row.categoryLegacyCode,
        quantity: row.quantity,
      })),
    ).map((row) => ({
      categoryId: row.categoryId,
      categoryTitle: row.categoryTitle,
      quantityLabel: formatQuantity(row.quantity),
    }));
  }, [eligibleQuery.data, selectedUnits]);

  const materialCategoryTotals = useMemo<CategoryTotal[]>(() => {
    const totals = new Map<
      string,
      { categoryTitle: string; categoryLegacyCode: string; parts: Map<MaterialUnit, number> }
    >();
    for (const line of selectedMaterialLines) {
      const quantity = Number(materialQty[line.contractItemId] || 0);
      const current = totals.get(line.categoryId);
      if (current)
        current.parts.set(
          line.unitOfMeasurementSelected,
          (current.parts.get(line.unitOfMeasurementSelected) ?? 0) + quantity,
        );
      else {
        totals.set(line.categoryId, {
          categoryTitle: line.categoryTitle,
          categoryLegacyCode: line.categoryLegacyCode,
          parts: new Map([[line.unitOfMeasurementSelected, quantity]]),
        });
      }
    }
    return sortByLegacyCode(
      [...totals.entries()].map(([categoryId, row]) => ({
        categoryId,
        categoryTitle: row.categoryTitle,
        categoryLegacyCode: row.categoryLegacyCode,
        parts: row.parts,
      })),
    ).map((row) => ({
      categoryId: row.categoryId,
      categoryTitle: row.categoryTitle,
      quantityLabel: formatMaterialParts(row.parts, locale),
    }));
  }, [locale, materialQty, selectedMaterialLines]);

  const grandTotal = selectedUnitCount + selectedMaterialLines.length;
  const selectedContractLabel = eligibleQuery.data
    ? `${eligibleQuery.data.contract.reviewNumber} - ${eligibleQuery.data.contract.customerName}`
    : "";
  const canContinue =
    !!contractId &&
    !!eligibleQuery.data &&
    !eligibleQuery.isFetching &&
    (selectedUnitCount > 0 || selectedMaterialLines.length > 0);

  function toggleUnits(unitIds: string[], checked: boolean) {
    setSelectedUnits((current) => {
      const next = new Set(current);
      for (const id of unitIds) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function goToConfirm() {
    setError("");
    if (!contractId || !eligibleQuery.data) {
      setError(translate("Select a contract review.", "اختر مراجعة عقد."));
      return;
    }
    if (selectedUnitCount === 0 && selectedMaterialLines.length === 0) {
      setError(
        translate(
          "Select at least one product unit or manufactured-material quantity.",
          "اختر وحدة منتج واحدة أو كمية مادة مصنّعة واحدة على الأقل.",
        ),
      );
      return;
    }
    for (const line of eligibleQuery.data.materials) {
      const quantity = Number(materialQty[line.contractItemId] || 0);
      if (quantity < 0 || quantity > line.remainingQuantity) {
        setError(
          translate(
            `Quantity for ${line.materialTitle} exceeds the remaining quantity.`,
            `كمية ${line.materialTitle} تتجاوز الكمية المتبقية.`,
          ),
        );
        return;
      }
    }
    setStep("confirm");
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!contractId || !eligibleQuery.data) {
        throw new Error(translate("Select a contract review.", "اختر مراجعة عقد."));
      }
      const materialItems = eligibleQuery.data.materials
        .map((line) => ({
          contractItemId: line.contractItemId,
          quantity: Number(materialQty[line.contractItemId] || 0),
          unitOfMeasurementSelected: line.unitOfMeasurementSelected,
          notes: null,
        }))
        .filter((line) => line.quantity > 0);
      const unitIds = (eligibleQuery.data.units ?? [])
        .filter((unit) => !unit.alreadyPlanned && selectedUnits.has(unit.id))
        .map((unit) => unit.id);
      if (unitIds.length === 0 && materialItems.length === 0) {
        throw new Error(
          translate(
            "Select at least one product unit or manufactured-material quantity.",
            "اختر وحدة منتج واحدة أو كمية مادة مصنّعة واحدة على الأقل.",
          ),
        );
      }
      return await productionPlansApi.createBatch({
        privateRequest,
        dto: {
          department,
          contractId,
          plannedDeliveryDate: dateOnlyToTwoPmIso(deliveryDate),
          currentAction: null,
          notes: notes.trim() || null,
          unitIds,
          materialItems,
        },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
      onClose();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  const title = step === "confirm" ? translate("Confirm batch", "تأكيد الدفعة") : translate("Add batch", "إضافة دفعة");

  return (
    <Modal opened={opened} onClose={onClose} title={title} size="xl">
      <div className="flex max-h-[75vh] flex-col gap-3 overflow-auto text-xs">
        {error ? <ErrorAlert error={error} /> : null}

        {step === "select" ? (
          <>
            <DataSelect
              label={translate("Contract review", "مراجعة العقد")}
              placeholder={translate("Search", "ابحث")}
              data={contractOptions}
              value={contractId}
              setValue={setContractId}
              searchable
              onSearchChange={setKeyword}
              filter={({ options }) => options}
              nothingFoundMessage={
                contractsQuery.isFetching
                  ? translate("Searching...", "جاري البحث...")
                  : translate("No contract reviews found", "لا توجد مراجعات عقود")
              }
              size="xs"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <DatePickerInput
                label={translate("Delivery date", "تاريخ التسليم")}
                placeholder={translate("Select date", "اختر التاريخ")}
                value={deliveryDate}
                onChange={setDeliveryDate}
                size="xs"
              />
              <TextInput
                label={translate("Notes", "ملاحظات")}
                placeholder={translate("Enter notes", "أدخل الملاحظات")}
                value={notes}
                onChange={(event) => setNotes(event.currentTarget.value)}
                size="xs"
              />
            </div>

            {eligibleQuery.isFetching ? <LoadingSection /> : null}

            {eligibleQuery.error ? <ErrorAlert error={getErrorMessage(locale, eligibleQuery.error)} /> : null}

            {eligibleQuery.data ? (
              <>
                {eligibleQuery.data.units.length === 0 && eligibleQuery.data.materials.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    {translate(
                      "No remaining manufactured units or manufactured-material quantities for this department.",
                      "لا توجد وحدات مصنّعة أو كميات مواد مصنّعة متبقية لهذا القسم.",
                    )}
                  </p>
                ) : null}

                {hasEligibleItems ? (
                  <div className="flex flex-col gap-2 border-t border-gray-100 pt-2">
                    <TextInput
                      value={itemSearch}
                      onChange={(event) => setItemSearch(event.currentTarget.value)}
                      placeholder={translate(
                        "Search by name, code, or serial number",
                        "ابحث بالاسم أو الكود أو الرقم المسلسل",
                      )}
                      aria-label={translate("Search contract items", "البحث في بنود العقد")}
                      leftSection={<Search size={14} />}
                      rightSection={
                        itemSearch ? (
                          <CloseButton
                            size="sm"
                            onClick={() => setItemSearch("")}
                            aria-label={translate("Clear search", "مسح البحث")}
                          />
                        ) : null
                      }
                      size="xs"
                      className="w-full"
                    />
                    {isSearchingItems ? (
                      <span className="text-xs text-gray-500 tabular-nums">
                        {visibleResultCount === 1
                          ? translate("1 result", "نتيجة واحدة")
                          : translate(`${visibleResultCount} results`, `${visibleResultCount} نتائج`)}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {isSearchingItems && visibleResultCount === 0 ? (
                  <NoResultsSection
                    keyword={itemSearch.trim()}
                    button={{ text: translate("Clear search", "مسح البحث"), onClick: () => setItemSearch("") }}
                    className="p-6"
                  />
                ) : null}

                {visibleProductGroups.length > 0 ? (
                  <section className="flex flex-col gap-4">
                    {visibleProductGroups.map((category) => {
                      const categorySelectableIds = selectableUnitIds(category.products.flatMap((product) => product.units));
                      const categorySelectedCount = categorySelectableIds.filter((id) => selectedUnits.has(id)).length;
                      const categoryAllSelected =
                        categorySelectableIds.length > 0 && categorySelectedCount === categorySelectableIds.length;
                      return (
                        <div key={category.categoryId} className="flex flex-col gap-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-gray-50 px-2 py-1.5">
                            <span className="font-semibold text-gray-800">{category.categoryTitle}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500">
                                {translate(
                                  `${categorySelectedCount}/${categorySelectableIds.length}`,
                                  `${categorySelectedCount}/${categorySelectableIds.length}`,
                                )}
                              </span>
                              {categorySelectableIds.length > 0 ? (
                                <Checkbox
                                  size="xs"
                                  color="haze"
                                  checked={categoryAllSelected}
                                  indeterminate={categorySelectedCount > 0 && !categoryAllSelected}
                                  onChange={(event) => toggleUnits(categorySelectableIds, event.currentTarget.checked)}
                                  aria-label={translate("Select category units", "تحديد وحدات الفئة")}
                                />
                              ) : null}
                            </div>
                          </div>
                          {category.products.map((product) => {
                            const productSelectableIds = selectableUnitIds(product.allUnits);
                            const visibleSelectableIds = selectableUnitIds(product.units);
                            const productSelectedCount = productSelectableIds.filter((id) => selectedUnits.has(id)).length;
                            const fullyPlanned = product.allUnits.length > 0 && productSelectableIds.length === 0;
                            const visibleSelectedCount = visibleSelectableIds.filter((id) => selectedUnits.has(id)).length;
                            const productAllSelected =
                              visibleSelectableIds.length > 0 && visibleSelectedCount === visibleSelectableIds.length;
                            return (
                              <div
                                key={product.contractItemId}
                                className={`overflow-hidden rounded-lg border border-gray-100 ${fullyPlanned ? "bg-gray-50/60 opacity-70" : "bg-white"}`}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 px-2.5 py-2.5">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-1.5 text-gray-500">
                                      <span className="font-mono">{product.productCode}</span>
                                      {!fullyPlanned ? (
                                        <>
                                          <span className="text-gray-300">·</span>
                                          <span>
                                            {product.unitsFiltered
                                              ? translate(
                                                  `${product.units.length} of ${product.allUnits.length} units match`,
                                                  `${product.units.length} من ${product.allUnits.length} وحدات مطابقة`,
                                                )
                                              : translate(
                                                  `${productSelectedCount}/${productSelectableIds.length} units`,
                                                  `${productSelectedCount}/${productSelectableIds.length} وحدة`,
                                                )}
                                          </span>
                                        </>
                                      ) : null}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-x-2">
                                      <span className={`font-semibold ${fullyPlanned ? "text-gray-500" : "text-gray-900"}`}>
                                        {product.productTitle}
                                      </span>
                                      <span className="text-gray-500">
                                        {formatDimensionLabel(product.productDimension, translation.productDimensionUnit)}
                                      </span>
                                    </div>
                                    {product.contractItemTitle?.trim() ? (
                                      <p className="mt-1 text-xs leading-relaxed text-gray-600">
                                        {product.contractItemTitle.trim()}
                                      </p>
                                    ) : null}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {fullyPlanned ? (
                                      <Badge size="xs" variant="light" color="gray" className="normal-case">
                                        {translate("Already planned", "مخطط بالفعل")}
                                      </Badge>
                                    ) : (
                                      <Checkbox
                                        size="xs"
                                        color="haze"
                                        checked={productAllSelected}
                                        indeterminate={visibleSelectedCount > 0 && !productAllSelected}
                                        onChange={(event) => toggleUnits(visibleSelectableIds, event.currentTarget.checked)}
                                        label={translate("Select all", "تحديد الكل")}
                                        aria-label={translate(
                                          `Select all units of ${product.productTitle}`,
                                          `تحديد الكل من وحدات ${product.productTitle}`,
                                        )}
                                      />
                                    )}
                                  </div>
                                </div>
                                <div className="overflow-x-auto">
                                  <Table
                                    className={TABLE_CLASS_NAME}
                                    horizontalSpacing="xs"
                                    verticalSpacing={4}
                                    withColumnBorders
                                  >
                                    <Table.Thead>
                                      <Table.Tr>
                                        <Table.Th className="w-10" />
                                        <Table.Th className="w-[40%]">{translate("Serial", "المسلسل")}</Table.Th>
                                        <Table.Th>{translate("Status", "الحالة")}</Table.Th>
                                      </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                      {product.units.map((unit) => {
                                        const disabled = unit.alreadyPlanned;
                                        return (
                                          <Table.Tr
                                            key={unit.id}
                                            className={disabled ? "bg-gray-50/60 text-gray-400" : "text-gray-700"}
                                          >
                                            <Table.Td>
                                              <Checkbox
                                                className="mt-0.5"
                                                size="xs"
                                                color="haze"
                                                checked={disabled || selectedUnits.has(unit.id)}
                                                disabled={disabled}
                                                onChange={(event) => toggleUnits([unit.id], event.currentTarget.checked)}
                                              />
                                            </Table.Td>
                                            <Table.Td className="font-mono">{unit.serialNumber}</Table.Td>
                                            <Table.Td>
                                              {disabled
                                                ? translate("Already planned", "مخطط بالفعل")
                                                : translate("Available", "متاح")}
                                            </Table.Td>
                                          </Table.Tr>
                                        );
                                      })}
                                    </Table.Tbody>
                                  </Table>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </section>
                ) : null}

                {visibleMaterialGroups.length > 0 ? (
                  <section className="flex flex-col gap-4">
                    {visibleMaterialGroups.map((category) => (
                      <div key={category.categoryId} className="overflow-hidden rounded-lg border border-gray-100">
                        <div className="bg-gray-50 px-2 py-1.5 font-semibold text-gray-800">{category.categoryTitle}</div>
                        <div className="overflow-x-auto">
                          <Table className={TABLE_CLASS_NAME} horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
                            <Table.Thead>
                              <Table.Tr>
                                <Table.Th className="w-[50%]">{translate("Material", "المادة")}</Table.Th>
                                <Table.Th className="w-[15%]">{translate("Remaining", "المتبقي")}</Table.Th>
                                <Table.Th>{translate("Plan quantity", "كمية التخطيط")}</Table.Th>
                              </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                              {category.lines.map((line) => (
                                <Table.Tr key={line.contractItemId}>
                                  <Table.Td>
                                    <div className="font-mono text-xs text-gray-500">{line.materialCode}</div>
                                    <div>{line.materialTitle}</div>
                                    {line.contractItemTitle?.trim() ? (
                                      <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
                                        {line.contractItemTitle.trim()}
                                      </p>
                                    ) : null}
                                  </Table.Td>
                                  <Table.Td>
                                    {formatQuantity(line.remainingQuantity)}{" "}
                                    {getMaterialUnitLabel(line.unitOfMeasurementSelected, locale)}
                                  </Table.Td>
                                  <Table.Td
                                    className={INPUT_CELL_CLASS_NAME}
                                    onClick={(event) => event.currentTarget.querySelector("input")?.focus()}
                                  >
                                    <NumberInput
                                      variant="unstyled"
                                      radius={0}
                                      hideControls
                                      styles={CELL_INPUT_STYLES}
                                      min={0}
                                      max={line.remainingQuantity}
                                      placeholder={translate("Enter quantity", "أدخل الكمية")}
                                      value={materialQty[line.contractItemId] ?? ""}
                                      onChange={(value) =>
                                        setMaterialQty((current) => ({
                                          ...current,
                                          [line.contractItemId]: value === "" ? "" : Number(value),
                                        }))
                                      }
                                    />
                                  </Table.Td>
                                </Table.Tr>
                              ))}
                            </Table.Tbody>
                          </Table>
                        </div>
                      </div>
                    ))}
                  </section>
                ) : null}
              </>
            ) : null}
          </>
        ) : (
          <>
            <p className="text-xs text-gray-500">
              {translate(
                "Review the category totals before adding this batch.",
                "راجع إجماليات الفئات قبل إضافة هذه الدفعة.",
              )}
            </p>
            <div className="rounded-lg border border-gray-100 px-3 py-1">
              <SummaryRow label={translate("Contract review", "مراجعة العقد")} value={selectedContractLabel || "-"} />
              <SummaryRow
                label={translate("Delivery date", "تاريخ التسليم")}
                value={deliveryDate ? formatDate(deliveryDate, locale) : translate("No date", "بدون موعد")}
              />
              <SummaryRow label={translate("Notes", "ملاحظات")} value={notes.trim() || "-"} />
            </div>

            {productCategoryTotals.length > 0 ? (
              <section className="overflow-hidden rounded-lg border border-gray-100">
                <div className="bg-gray-50 px-2 py-1.5 font-semibold text-gray-800">
                  {translate("Product categories", "فئات المنتجات")}
                </div>
                <Table className={TABLE_CLASS_NAME} horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th className="w-[70%]">{translate("Category", "الفئة")}</Table.Th>
                      <Table.Th>{translate("Units", "الوحدات")}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {productCategoryTotals.map((row) => (
                      <Table.Tr key={row.categoryId}>
                        <Table.Td>{row.categoryTitle}</Table.Td>
                        <Table.Td className="font-medium">{row.quantityLabel}</Table.Td>
                      </Table.Tr>
                    ))}
                    <Table.Tr>
                      <Table.Td className="font-semibold">{translate("Products total", "إجمالي المنتجات")}</Table.Td>
                      <Table.Td className="font-semibold">{formatQuantity(selectedUnitCount)}</Table.Td>
                    </Table.Tr>
                  </Table.Tbody>
                </Table>
              </section>
            ) : null}

            {materialCategoryTotals.length > 0 ? (
              <section className="overflow-hidden rounded-lg border border-gray-100">
                <div className="bg-gray-50 px-2 py-1.5 font-semibold text-gray-800">
                  {translate("Material categories", "فئات المواد")}
                </div>
                <Table className={TABLE_CLASS_NAME} horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th className="w-[70%]">{translate("Category", "الفئة")}</Table.Th>
                      <Table.Th>{translate("Quantity", "الكمية")}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {materialCategoryTotals.map((row) => (
                      <Table.Tr key={row.categoryId}>
                        <Table.Td>{row.categoryTitle}</Table.Td>
                        <Table.Td className="font-medium">{row.quantityLabel}</Table.Td>
                      </Table.Tr>
                    ))}
                    <Table.Tr>
                      <Table.Td className="font-semibold">{translate("Material lines", "بنود المواد")}</Table.Td>
                      <Table.Td className="font-semibold">{formatQuantity(selectedMaterialLines.length)}</Table.Td>
                    </Table.Tr>
                  </Table.Tbody>
                </Table>
              </section>
            ) : null}

            <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
              <span className="font-semibold text-gray-800">{translate("Total", "الإجمالي")}</span>
              <span className="font-semibold text-gray-900">{formatQuantity(grandTotal)}</span>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" onClick={step === "confirm" ? () => setStep("select") : onClose}>
            {step === "confirm" ? translate("Back", "رجوع") : translate("Close", "إغلاق")}
          </Button>
          {step === "select" ? (
            <Button size="xs" color="haze" disabled={!canContinue} onClick={goToConfirm}>
              {translate("Continue", "متابعة")}
            </Button>
          ) : (
            <Button size="xs" color="haze" loading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              {translate("Add batch", "إضافة دفعة")}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
