"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { ActionIcon, Button, NumberInput, SegmentedControl, Tabs, Textarea, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Minus, Plus, Trash2 } from "lucide-react";
import DataSelect from "@/components/ui/data-select";
import ProductDimensionModal from "@/components/global/data-modals/product-dimension-modal";
import SelectMaterial from "@/components/global/selections/remote-based/select-material";
import SelectProduct, { type SelectableProduct } from "@/components/global/selections/remote-based/select-product";
import useHasPermission from "@/hooks/use-has-permission";
import {
  getSalesLineKindLabel,
  materialTypesForKind,
  SALES_LINE_KINDS,
  SALES_LINE_KIND_VALUES,
  type SalesLineKind,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { getMaterialUnitLabel, getMaterialUnitSelectOptions, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatMoney } from "@/lib/helpers/format-money";
import { useI18n } from "@/lib/i18n/hooks";
import type { MaterialWithUnitConversionsSelection } from "@/types/material";
import type { ProductDimension } from "@/types/product";
import {
  createEmptyItem,
  isMaterialDraft,
  isProductDraft,
  isSuppliedProductDraft,
  isWarehouseMaterialDraft,
  type ItemDraft,
} from "../form-state";

const ASIDE_INPUT =
  "w-full min-w-0 bg-transparent py-2.5 text-base font-semibold text-gray-900 tabular-nums outline-none placeholder:font-normal placeholder:text-gray-400";

type LinesStepProps = {
  items: ItemDraft[];
  setItems: Dispatch<SetStateAction<ItemDraft[]>>;
  changeLineKind: (key: string, lineKind: SalesLineKind) => void;
  applyProduct: (key: string, product: SelectableProduct | null) => void;
  applyMaterial: (key: string, material: MaterialWithUnitConversionsSelection | null) => void;
  updateQuantity: (key: string, raw: number | string) => void;
  clearStepError: () => void;
};

export default function LinesStep({
  items,
  setItems,
  changeLineKind,
  applyProduct,
  applyMaterial,
  updateQuantity,
  clearStepError,
}: LinesStepProps) {
  const { locale, translate, translation } = useI18n();
  const canUpdateProduct = useHasPermission(PERMISSIONS.UPDATE_PRODUCT);
  const [dimensionModalOpened, { open: openDimensionModal, close: closeDimensionModal }] = useDisclosure(false);
  const [dimensionLineKey, setDimensionLineKey] = useState<string | null>(null);
  const dimensionUnit = translation.productDimensionUnit;
  const currency = translation.currency;
  const totalAmount = items.some((item) => item.unitPrice === "")
    ? null
    : items.reduce((sum, item) => sum + (lineAmount(item) ?? 0), 0);
  const dimensionLine = items.find((item) => item.key === dimensionLineKey) ?? null;
  const [kindFilter, setKindFilter] = useState<LineKindFilter>("all");
  const groups = (
    [
      { kind: SALES_LINE_KINDS.PRODUCT, items: items.filter(isProductDraft) },
      { kind: SALES_LINE_KINDS.SUPPLIED_PRODUCT, items: items.filter(isSuppliedProductDraft) },
      { kind: SALES_LINE_KINDS.MATERIAL, items: items.filter(isWarehouseMaterialDraft) },
    ] as const
  ).filter((group) => group.items.length > 0);
  const showKindFilter = groups.length > 1;
  const activeFilter: LineKindFilter =
    kindFilter === "all" || groups.some((group) => group.kind === kindFilter) ? kindFilter : "all";
  const visibleGroups = activeFilter === "all" ? groups : groups.filter((group) => group.kind === activeFilter);
  const showHeadings = showKindFilter && activeFilter === "all";
  const usedMaterialCodes = useMemo(
    () =>
      items
        .filter(isMaterialDraft)
        .map((item) => item.materialCode)
        .filter((code): code is string => !!code),
    [items],
  );

  function handleOpenDimensionModal(key: string) {
    setDimensionLineKey(key);
    openDimensionModal();
  }

  function handleCloseDimensionModal() {
    closeDimensionModal();
    setDimensionLineKey(null);
  }

  function handleDimensionCreated(dimension: ProductDimension) {
    if (!dimensionLineKey) return;
    setItems((current) =>
      current.map((row) =>
        row.key === dimensionLineKey
          ? { ...row, dimensions: [...row.dimensions, dimension], productDimensionId: dimension.id }
          : row,
      ),
    );
    clearStepError();
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <ProductDimensionModal
        opened={dimensionModalOpened}
        close={handleCloseDimensionModal}
        productCode={dimensionLine?.productCode ?? ""}
        isFirstDimension={(dimensionLine?.dimensions.length ?? 0) === 0}
        onCreated={handleDimensionCreated}
      />
      {showKindFilter ? (
        <LineKindFilter
          value={activeFilter}
          onChange={setKindFilter}
          options={[
            { value: "all", label: translate("All", "الكل"), count: items.length },
            ...groups.map((group) => ({
              value: group.kind,
              label: getSalesLineKindLabel(group.kind, locale),
              count: group.items.length,
            })),
          ]}
        />
      ) : null}
      {visibleGroups.map((group) => (
        <div key={group.kind} className="flex flex-col gap-3">
          {showHeadings ? (
            <h3 className="text-sm font-semibold text-gray-800">{getSalesLineKindLabel(group.kind, locale)}</h3>
          ) : null}
          {group.items.map((item, index) => {
            const amount = lineAmount(item);
            const headerTitle = isMaterialDraft(item)
              ? item.materialTitle || translate("Line", "البند")
              : item.productTitle || translate("Line", "البند");
            const typeLocked = !!item.id;

            return (
              <article key={item.key} className="overflow-hidden rounded-xl bg-white">
                <header className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-gray-900">
                  <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                    <span className="bg-haze-100 text-haze-700 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-semibold">
                      {index + 1}
                    </span>
                    <span className="truncate">{headerTitle}</span>
                  </h3>
                  <Button
                    type="button"
                    variant="white"
                    color="clay"
                    size="sm"
                    leftSection={<Trash2 size={14} />}
                    onClick={() => setItems((current) => current.filter((row) => row.key !== item.key))}
                    className="shrink-0"
                  >
                    {translate("Remove", "حذف")}
                  </Button>
                </header>

                <div className="flex flex-col lg:flex-row">
                  <div className="grid min-w-0 flex-1 grid-cols-1 items-start gap-3 p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <p className="mb-1.5 text-sm font-medium text-gray-700">
                        {translate("Line type", "نوع البند")}
                        <span className="text-clay-600"> *</span>
                      </p>
                      <SegmentedControl
                        fullWidth
                        value={item.lineKind}
                        disabled={typeLocked}
                        onChange={(value) => {
                          const next = value as SalesLineKind;
                          changeLineKind(item.key, next);
                          if (kindFilter !== "all") setKindFilter(next);
                        }}
                        data={SALES_LINE_KIND_VALUES.map((kind) => ({
                          value: kind,
                          label: getSalesLineKindLabel(kind, locale),
                        }))}
                        color="haze"
                        radius="md"
                      />
                    </div>

                    {isProductDraft(item) ? (
                      <>
                        <SelectProduct
                          value={item.productCode}
                          setValue={(next) => {
                            const resolved = typeof next === "function" ? next(item.productCode) : next;
                            if (!resolved) applyProduct(item.key, null);
                          }}
                          onProductSelect={(product) => applyProduct(item.key, product)}
                          label={translate("Product", "المنتج")}
                          placeholder={translate("Search products", "ابحث عن المنتجات")}
                          withBrowseModal
                          withCreateInBrowse
                          required
                        />
                        <div className="flex w-full min-w-0 items-end gap-2">
                          <div className="min-w-0 flex-1">
                            <DataSelect
                              value={item.productDimensionId}
                              setValue={(next) => {
                                const resolved = typeof next === "function" ? next(item.productDimensionId) : next;
                                setItems((current) =>
                                  current.map((row) =>
                                    row.key === item.key ? { ...row, productDimensionId: resolved } : row,
                                  ),
                                );
                                clearStepError();
                              }}
                              data={item.dimensions.map((option) => ({
                                value: option.id,
                                label: formatDimensionLabelText(option, dimensionUnit),
                              }))}
                              label={translate("Dimension", "المقاس")}
                              placeholder={
                                item.productCode
                                  ? translate("Choose a dimension", "اختر مقاسًا")
                                  : translate("Choose a product first", "اختر منتجًا أولاً")
                              }
                              disabled={!item.productCode || item.dimensions.length === 0}
                              required
                            />
                          </div>
                          {canUpdateProduct && item.productCode && (
                            <Tooltip label={translate("Add dimension", "إضافة مقاس")} withArrow>
                              <ActionIcon
                                type="button"
                                size={36}
                                variant="light"
                                color="haze"
                                className="shrink-0"
                                aria-label={translate("Add dimension", "إضافة مقاس")}
                                onClick={() => handleOpenDimensionModal(item.key)}
                              >
                                <Plus size={15} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <SelectMaterial
                          value={item.materialCode}
                          setValue={(next) => {
                            const resolved = typeof next === "function" ? next(item.materialCode) : next;
                            if (!resolved) applyMaterial(item.key, null);
                          }}
                          onMaterialSelect={(material) => applyMaterial(item.key, material)}
                          excludeCodes={usedMaterialCodes.filter((code) => code !== item.materialCode)}
                          materialTypes={materialTypesForKind(item.lineKind) ?? undefined}
                          label={getSalesLineKindLabel(item.lineKind, locale)}
                          placeholder={
                            isSuppliedProductDraft(item)
                              ? translate("Search supplied products", "ابحث عن منتجات موردة")
                              : translate("Search materials and spare parts", "ابحث عن مواد وقطع غيار")
                          }
                          withBrowseModal
                          required
                        />
                        {isSuppliedProductDraft(item) ? null : (
                          <DataSelect
                            value={item.unitOfMeasurementSelected}
                            setValue={(next) => {
                              const resolved = typeof next === "function" ? next(item.unitOfMeasurementSelected) : next;
                              setItems((current) =>
                                current.map((row) =>
                                  row.key === item.key
                                    ? { ...row, unitOfMeasurementSelected: resolved as MaterialUnit | null }
                                    : row,
                                ),
                              );
                              clearStepError();
                            }}
                            data={
                              item.materialBaseUnit
                                ? getMaterialUnitSelectOptions(item.materialBaseUnit, item.materialUnitConversions, locale)
                                : []
                            }
                            label={translate("Unit", "الوحدة")}
                            placeholder={
                              item.materialCode
                                ? translate("Choose a unit", "اختر وحدة")
                                : translate("Choose a material first", "اختر مادة أولاً")
                            }
                            disabled={!item.materialBaseUnit}
                            required
                          />
                        )}
                      </>
                    )}

                    <Textarea
                      value={item.title}
                      onChange={(event) => {
                        const title = event.currentTarget.value;
                        setItems((current) => current.map((row) => (row.key === item.key ? { ...row, title } : row)));
                      }}
                      label={translate("Description", "البيان")}
                      placeholder={
                        (isMaterialDraft(item) ? item.materialTitle : item.productTitle) ||
                        translate("Line description", "بيان البند")
                      }
                      radius="md"
                      autosize
                      minRows={2}
                      className="sm:col-span-2"
                    />
                    <Textarea
                      value={item.notes}
                      onChange={(event) => {
                        const notes = event.currentTarget.value;
                        setItems((current) => current.map((row) => (row.key === item.key ? { ...row, notes } : row)));
                      }}
                      label={translate("Notes", "ملاحظات")}
                      placeholder={translate("Optional notes", "ملاحظات اختيارية")}
                      radius="md"
                      autosize
                      minRows={1}
                      className="sm:col-span-2"
                    />
                  </div>

                  <aside className="flex w-full shrink-0 flex-col border-t border-gray-200 bg-gray-50 lg:w-80 lg:border-s lg:border-t-0">
                    <div className="border-b border-gray-200 px-4 py-2.5">
                      <p className="text-xs font-semibold tracking-wide text-gray-500">
                        {translate("Line pricing", "تسعير البند")}
                      </p>
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <label className="block">
                        <span className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-gray-600">
                          <span>{translate("Unit price", "سعر الوحدة")}</span>
                          <span className="font-normal text-gray-400">{currency}</span>
                        </span>
                        <div className="focus-within:border-haze-600 focus-within:ring-haze-200 rounded-lg border border-gray-200 bg-white px-3 transition-colors focus-within:ring-1">
                          <NumberInput
                            value={item.unitPrice}
                            onChange={(value) => {
                              setItems((current) =>
                                current.map((row) =>
                                  row.key === item.key ? { ...row, unitPrice: value === "" ? "" : Number(value) } : row,
                                ),
                              );
                              clearStepError();
                            }}
                            placeholder="0.00"
                            min={0}
                            decimalScale={2}
                            allowNegative={false}
                            hideControls
                            variant="unstyled"
                            classNames={{ input: ASIDE_INPUT }}
                          />
                        </div>
                      </label>

                      <label className="block">
                        <span className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-gray-600">
                          <span>
                            {translate("Quantity", "الكمية")}
                            <span className="text-clay-600"> *</span>
                          </span>
                          {isWarehouseMaterialDraft(item) && item.unitOfMeasurementSelected ? (
                            <span className="font-normal text-gray-400">
                              {getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}
                            </span>
                          ) : null}
                        </span>
                        {isMaterialDraft(item) ? (
                          <div className="focus-within:border-haze-600 focus-within:ring-haze-200 rounded-lg border border-gray-200 bg-white px-3 transition-colors focus-within:ring-1">
                            <NumberInput
                              value={item.quantity}
                              onChange={(value) => updateQuantity(item.key, value)}
                              placeholder="0"
                              min={0}
                              decimalScale={6}
                              allowNegative={false}
                              hideControls
                              required
                              variant="unstyled"
                              classNames={{ input: ASIDE_INPUT }}
                            />
                          </div>
                        ) : (
                          <div className="focus-within:border-haze-600 focus-within:ring-haze-200 flex items-stretch overflow-hidden rounded-lg border border-gray-200 bg-white transition-colors focus-within:ring-1">
                            <button
                              type="button"
                              aria-label={translate("Decrease quantity", "إنقاص الكمية")}
                              disabled={item.quantity !== "" && Number(item.quantity) <= 1}
                              onClick={() => {
                                const current = item.quantity === "" ? 1 : Number(item.quantity);
                                updateQuantity(item.key, Math.max(1, current - 1));
                              }}
                              className="flex w-10 shrink-0 items-center justify-center border-e border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Minus size={14} />
                            </button>
                            <NumberInput
                              value={item.quantity}
                              onChange={(value) => updateQuantity(item.key, value)}
                              placeholder="1"
                              min={1}
                              allowDecimal={false}
                              allowNegative={false}
                              hideControls
                              required
                              variant="unstyled"
                              classNames={{ input: `${ASIDE_INPUT} px-2! text-center` }}
                            />
                            <button
                              type="button"
                              aria-label={translate("Increase quantity", "زيادة الكمية")}
                              onClick={() => {
                                const current = item.quantity === "" ? 0 : Number(item.quantity);
                                updateQuantity(item.key, current + 1);
                              }}
                              className="flex w-10 shrink-0 items-center justify-center border-s border-gray-200 text-gray-600 transition-colors hover:bg-gray-50"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        )}
                      </label>

                      <div className="mt-auto rounded-lg bg-white px-3 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-haze-700 text-xs font-medium">{translate("Amount", "المبلغ")}</p>
                          <p className="text-haze-600/80 text-xs">{currency}</p>
                        </div>
                        <p className="text-haze-700 mt-1 text-xl font-semibold tracking-tight tabular-nums">
                          {amount == null ? translate("Not priced", "غير مسعّر") : formatMoney(amount)}
                        </p>
                      </div>
                    </div>
                  </aside>
                </div>
              </article>
            );
          })}
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3">
        <Button
          type="button"
          variant="light"
          color="haze"
          leftSection={<Plus size={16} />}
          onClick={() =>
            setItems((current) => [
              ...current,
              createEmptyItem(activeFilter === "all" ? SALES_LINE_KINDS.PRODUCT : activeFilter),
            ])
          }
        >
          {translate("Add line", "إضافة بند")}
        </Button>
        <div className="text-end">
          <p className="text-xs text-gray-500">{translate(`Total (${currency})`, `الإجمالي (${currency})`)}</p>
          <p className="text-haze-700 text-base font-semibold tabular-nums">
            {totalAmount == null ? translate("Not priced", "غير مسعّر") : formatMoney(totalAmount)}
          </p>
        </div>
      </div>
    </section>
  );
}

type LineKindFilter = "all" | SalesLineKind;

function LineKindFilter({
  value,
  onChange,
  options,
}: {
  value: LineKindFilter;
  onChange: (value: LineKindFilter) => void;
  options: { value: LineKindFilter; label: string; count: number }[];
}) {
  return (
    <Tabs
      value={value}
      onChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) onChange(option.value);
      }}
      color="haze"
      className="max-w-full min-w-0"
      styles={{
        list: {
          flexWrap: "nowrap",
          overflowX: "auto",
          overscrollBehaviorX: "contain",
        },
        tab: { flexShrink: 0 },
      }}
    >
      <Tabs.List>
        {options.map((option) => (
          <Tabs.Tab
            key={option.value}
            value={option.value}
            rightSection={<span className="text-xs tabular-nums">{option.count}</span>}
          >
            {option.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs>
  );
}

function lineAmount(item: ItemDraft) {
  if (item.unitPrice === "" || item.quantity === "") return null;
  return Number(item.unitPrice) * Number(item.quantity);
}
