"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ActionIcon, Button, NumberInput, Textarea, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Plus } from "lucide-react";
import DataSelect from "@/components/ui/data-select";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import ProductDimensionModal from "@/components/global/data-modals/product-dimension-modal";
import SelectMaterial from "@/components/global/selections/remote-based/select-material";
import SelectProduct, { type SelectableProduct } from "@/components/global/selections/remote-based/select-product";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import contractsApi from "@/lib/api/contracts";
import materialsApi from "@/lib/api/materials";
import productsApi from "@/lib/api/products";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getSalesLineKindLabel,
  materialTypesForKind,
  SALES_LINE_KINDS,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import { getMaterialUnitLabel, getMaterialUnitSelectOptions, MATERIAL_UNITS, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatMoney } from "@/lib/helpers/format-money";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ContractDetailed, ContractItem } from "@/types/contract";
import type { MaterialUnitConversionSummary, MaterialWithUnitConversionsSelection } from "@/types/material";
import type { ProductDimension } from "@/types/product";
import type { ProductSourceType } from "@/lib/constants/enums/product-source-types";
import LegacyItemUnitsTable from "./legacy-item-units-table";
import {
  droppedUnitsHaveContent,
  isImportedSource,
  isMaterialDraft,
  isProductDraft,
  isSuppliedProductDraft,
  isWarehouseMaterialDraft,
  lineIdentityLocked,
  minProductQuantity,
  toItemDraftFromContract,
  toUpdateLineDto,
  unitsForQuantity,
  validateItemsStep,
  validateUnitsStep,
  type ItemDraft,
} from "../../legacy/create/form-state";

export default function UpdateLegacyItemModal({
  opened,
  onClose,
  contract,
  item,
}: {
  opened: boolean;
  onClose: () => void;
  contract: ContractDetailed;
  item: ContractItem | null;
}) {
  const { locale, translate, translation } = useI18n();
  const queryClient = useQueryClient();
  const privateRequest = usePrivateRequest();
  const canAddDimension = useHasPermission(PERMISSIONS.ADD_PRODUCT_DIMENSION);
  const [dimensionModalOpened, { open: openDimensionModal, close: closeDimensionModal }] = useDisclosure(false);
  const [draft, setDraft] = useState<ItemDraft | null>(null);
  const [validationError, setValidationError] = useState("");
  const dimensionUnit = translation.productDimensionUnit;
  const currency = translation.currency;

  const productCode = item && item.itemType === LINE_ITEM_TYPES.PRODUCT ? item.productCode : null;
  const materialCode = item && item.itemType === LINE_ITEM_TYPES.MATERIAL ? item.materialCode : null;

  const productQuery = useQuery({
    queryKey: queryKeys.products.detail(productCode ?? ""),
    queryFn: ({ signal }) => productsApi.get({ privateRequest, code: productCode!, signal }),
    staleTime: staleTimes.products,
    enabled: opened && !!productCode,
  });

  const dimensionsQuery = useQuery({
    queryKey: queryKeys.products.dimensions(productCode ?? ""),
    queryFn: ({ signal }) => productsApi.listDimensions({ privateRequest, code: productCode!, signal }),
    staleTime: staleTimes.products,
    enabled: opened && !!productCode,
  });

  const materialQuery = useQuery({
    queryKey: queryKeys.materials.detail(materialCode ?? ""),
    queryFn: ({ signal }) => materialsApi.get({ privateRequest, code: materialCode!, signal }),
    staleTime: staleTimes.materials,
    enabled: opened && !!materialCode,
  });

  const catalogFetching =
    (!!productCode && (productQuery.isFetching || dimensionsQuery.isFetching)) ||
    (!!materialCode && materialQuery.isFetching);
  const catalogError = productQuery.error ?? dimensionsQuery.error ?? materialQuery.error;
  const catalogReady =
    !!item &&
    (!productCode || (!!productQuery.data && !!dimensionsQuery.data)) &&
    (!materialCode || !!materialQuery.data);

  useEffect(() => {
    if (!opened || !item || !catalogReady) {
      if (!opened) {
        setDraft(null);
        setValidationError("");
      }
      return;
    }

    const productsByCode = new Map<
      string,
      { title: string; sourceType: ProductSourceType; dimensions: ProductDimension[] }
    >();
    if (productCode && productQuery.data && dimensionsQuery.data) {
      productsByCode.set(productCode, {
        title: productQuery.data.title,
        sourceType: productQuery.data.sourceType,
        dimensions: dimensionsQuery.data,
      });
    }

    const materialsByCode = new Map<string, { unitConversions: MaterialUnitConversionSummary[] }>();
    if (materialCode && materialQuery.data) {
      materialsByCode.set(materialCode, { unitConversions: materialQuery.data.unitConversions ?? [] });
    }

    setDraft(toItemDraftFromContract(item, productsByCode, materialsByCode));
    setValidationError("");
    // Seed the draft once catalog data for this line is ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, item?.id, catalogReady]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!draft || !item) throw new Error("Missing line");
      return contractsApi.updateLegacyItem({
        privateRequest,
        id: contract.id,
        itemId: item.id,
        dto: toUpdateLineDto(draft),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
      handleClose();
    },
  });

  const siblingMaterialCodes = useMemo(() => {
    return contract.items
      .filter(
        (row) =>
          !row.cancelledAt &&
          row.itemType === LINE_ITEM_TYPES.MATERIAL &&
          row.id !== item?.id &&
          !!row.materialCode,
      )
      .map((row) => row.materialCode)
      .filter((code): code is string => !!code);
  }, [contract.items, item?.id]);

  const siblingSerials = useMemo(() => {
    const serials = new Set<string>();
    const supplierSerials = new Set<string>();
    for (const row of contract.items) {
      if (row.cancelledAt || row.itemType !== LINE_ITEM_TYPES.PRODUCT || row.id === item?.id) continue;
      for (const unit of row.productUnits) {
        if (unit.cancelledAt) continue;
        if (unit.serialNumber.trim()) serials.add(unit.serialNumber.trim());
        if (unit.supplierSerialNumber?.trim()) supplierSerials.add(unit.supplierSerialNumber.trim());
      }
    }
    return { serials, supplierSerials };
  }, [contract.items, item?.id]);

  function handleClose() {
    onClose();
    setTimeout(() => {
      setDraft(null);
      setValidationError("");
      mutation.reset();
    }, 250);
  }

  function patchDraft(patch: Partial<ItemDraft> | ((current: ItemDraft) => ItemDraft)) {
    setDraft((current) => {
      if (!current) return current;
      return typeof patch === "function" ? patch(current) : { ...current, ...patch };
    });
    setValidationError("");
  }

  function applyProduct(product: SelectableProduct | null) {
    patchDraft((current) => {
      if (!isProductDraft(current)) return current;
      if (!product) {
        return {
          ...current,
          productCode: null,
          productTitle: "",
          sourceType: current.sourceType,
          dimensions: [],
          productDimensionId: null,
        };
      }
      if (current.sourceType && product.sourceType !== current.sourceType) return current;
      const keepTitle = current.title.trim() !== "" && current.title !== current.productTitle;
      return {
        ...current,
        productCode: product.code,
        productTitle: product.title,
        sourceType: product.sourceType,
        dimensions: product.dimensions,
        productDimensionId: null,
        title: keepTitle ? current.title : product.title,
        units: isImportedSource(product.sourceType)
          ? current.units
          : current.units.map((unit) => ({ ...unit, supplierSerialNumber: "" })),
      };
    });
  }

  function applyMaterial(material: MaterialWithUnitConversionsSelection | null) {
    patchDraft((current) => {
      if (!isMaterialDraft(current) || lineIdentityLocked(current)) return current;
      if (!material) {
        return {
          ...current,
          materialCode: null,
          materialTitle: "",
          materialBaseUnit: null,
          materialUnitConversions: [],
          unitOfMeasurementSelected: isSuppliedProductDraft(current) ? MATERIAL_UNITS.COUNT : null,
        };
      }
      const keepTitle = current.title.trim() !== "" && current.title !== current.materialTitle;
      const conversions = material.unitConversions ?? [];
      const isSupplied = current.lineKind === SALES_LINE_KINDS.SUPPLIED_PRODUCT;
      const unitOfMeasurementSelected = isSupplied
        ? MATERIAL_UNITS.COUNT
        : conversions.length > 0
          ? null
          : material.unitOfMeasurement;
      return {
        ...current,
        materialCode: material.code,
        materialTitle: material.title,
        materialBaseUnit: material.unitOfMeasurement,
        materialUnitConversions: conversions,
        unitOfMeasurementSelected,
        title: keepTitle ? current.title : material.title,
        quantity: isSupplied && (current.quantity === "" || current.quantity === 0) ? 1 : current.quantity,
      };
    });
  }

  function updateQuantity(raw: number | string) {
    if (!draft) return;
    if (isMaterialDraft(draft)) {
      if (raw === "") {
        patchDraft({ quantity: "" });
        return;
      }
      const quantity = Number(raw);
      patchDraft({ quantity: !Number.isFinite(quantity) || quantity <= 0 ? "" : quantity });
      return;
    }

    const minQuantity = minProductQuantity(draft);
    const parsed = raw === "" ? minQuantity : Math.trunc(Number(raw));
    const quantity = !Number.isFinite(parsed) || parsed < minQuantity ? minQuantity : parsed;
    if (droppedUnitsHaveContent(draft.units, quantity)) {
      const confirmed = window.confirm(
        translate(
          "Reducing the quantity will discard unused serial numbers. Units already used in a later workflow will be kept. Continue?",
          "تقليل الكمية سيحذف الأرقام التسلسلية غير المستخدمة. ستبقى الوحدات المستخدمة في إجراء لاحق. هل تريد المتابعة؟",
        ),
      );
      if (!confirmed) return;
    }
    patchDraft({ quantity, units: unitsForQuantity(draft.units, quantity) });
  }

  function siblingSerialError() {
    if (!draft || !isProductDraft(draft)) return null;
    for (const [unitIndex, unit] of draft.units.entries()) {
      const serial = unit.serialNumber.trim();
      const place = translate(`Unit ${unitIndex + 1}`, `الوحدة ${unitIndex + 1}`);
      if (serial && siblingSerials.serials.has(serial)) {
        return translate(
          `${place}: serial number ${serial} is already used on another line.`,
          `${place}: الرقم التسلسلي ${serial} مستخدم في بند آخر.`,
        );
      }
      const supplierSerial = unit.supplierSerialNumber.trim();
      if (supplierSerial && siblingSerials.supplierSerials.has(supplierSerial)) {
        return translate(
          `${place}: supplier serial number ${supplierSerial} is already used on another line.`,
          `${place}: الرقم التسلسلي للمورد ${supplierSerial} مستخدم في بند آخر.`,
        );
      }
    }
    return null;
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || mutation.isPending) return;

    const error =
      validateItemsStep([draft], translate) ||
      (isProductDraft(draft) ? validateUnitsStep([draft], translate) : null) ||
      siblingSerialError();
    if (error) {
      setValidationError(error);
      return;
    }
    if (isMaterialDraft(draft) && draft.materialCode && siblingMaterialCodes.includes(draft.materialCode)) {
      setValidationError(
        isSuppliedProductDraft(draft)
          ? translate(
              `Supplied product ${draft.materialCode} is already on this contract review.`,
              `المنتج الموّرد ${draft.materialCode} موجود بالفعل في مراجعة العقد هذه.`,
            )
          : translate(
              `Material ${draft.materialCode} is already on this contract review.`,
              `المادة ${draft.materialCode} موجودة بالفعل في مراجعة العقد هذه.`,
            ),
      );
      return;
    }
    setValidationError("");
    mutation.mutate();
  }

  const identityLocked = !!draft && lineIdentityLocked(draft);
  const minQuantity = draft && isProductDraft(draft) ? minProductQuantity(draft) : 1;
  const amount =
    draft && draft.unitPrice !== "" && draft.quantity !== ""
      ? Number(draft.unitPrice) * Number(draft.quantity)
      : null;
  const error = validationError || (mutation.error ? getErrorMessage(locale, mutation.error) : "");

  return (
    <>
      <Modal opened={opened} onClose={handleClose} title={translate("Update line", "تعديل البند")} size="xl">
        {!item ? null : catalogFetching && !draft ? (
          <LoadingSection message={translate("Loading line...", "جاري تحميل البند...")} />
        ) : catalogError ? (
          <ErrorSection
            errorTitle={translate("Error loading line", "خطأ في تحميل البند")}
            errorMessage={getErrorMessage(locale, catalogError)}
            button={{
              text: translate("Try again", "حاول مرة أخرى"),
              onClick: () => {
                void productQuery.refetch();
                void dimensionsQuery.refetch();
                void materialQuery.refetch();
              },
            }}
          />
        ) : !draft ? (
          <LoadingSection message={translate("Loading line...", "جاري تحميل البند...")} />
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3">
              <p className="text-sm font-medium text-gray-800">{getSalesLineKindLabel(draft.lineKind, locale)}</p>
              <span className="text-xs font-medium text-gray-500">
                {amount == null
                  ? translate("Not priced", "غير مسعّر")
                  : `${formatMoney(amount)} ${currency}`}
              </span>
            </div>

            {isProductDraft(draft) ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectProduct
                  value={draft.productCode}
                  setValue={(next) => {
                    const resolved = typeof next === "function" ? next(draft.productCode) : next;
                    if (!resolved) applyProduct(null);
                  }}
                  onProductSelect={(product) => applyProduct(product)}
                  label={translate("Product", "المنتج")}
                  placeholder={translate("Search products", "ابحث عن المنتجات")}
                  withBrowseModal
                  withCreateInBrowse
                  lockedSourceType={draft.sourceType}
                  required
                />
                <div className="flex w-full min-w-0 items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <DataSelect
                      value={draft.productDimensionId}
                      setValue={(next) => {
                        const resolved = typeof next === "function" ? next(draft.productDimensionId) : next;
                        patchDraft({ productDimensionId: resolved });
                      }}
                      data={draft.dimensions.map((option) => ({
                        value: option.id,
                        label: formatDimensionLabelText(option, dimensionUnit),
                      }))}
                      label={translate("Dimension", "المقاس")}
                      placeholder={
                        draft.productCode
                          ? translate("Choose a dimension", "اختر مقاسًا")
                          : translate("Choose a product first", "اختر منتجًا أولاً")
                      }
                      disabled={!draft.productCode || draft.dimensions.length === 0}
                      required
                    />
                  </div>
                  {canAddDimension && draft.productCode ? (
                    <Tooltip label={translate("Add dimension", "إضافة مقاس")} withArrow>
                      <ActionIcon
                        type="button"
                        size={36}
                        variant="light"
                        color="haze"
                        className="shrink-0"
                        aria-label={translate("Add dimension", "إضافة مقاس")}
                        onClick={openDimensionModal}
                      >
                        <Plus size={15} />
                      </ActionIcon>
                    </Tooltip>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectMaterial
                  value={draft.materialCode}
                  setValue={(next) => {
                    const resolved = typeof next === "function" ? next(draft.materialCode) : next;
                    if (!resolved) applyMaterial(null);
                  }}
                  onMaterialSelect={(material) => applyMaterial(material)}
                  excludeCodes={siblingMaterialCodes}
                  materialTypes={materialTypesForKind(draft.lineKind) ?? undefined}
                  label={getSalesLineKindLabel(draft.lineKind, locale)}
                  placeholder={
                    isSuppliedProductDraft(draft)
                      ? translate("Search supplied products", "ابحث عن منتجات موردة")
                      : translate("Search materials and spare parts", "ابحث عن مواد وقطع غيار")
                  }
                  withBrowseModal
                  withCreateInBrowse
                  disabled={identityLocked}
                  required
                />
                {isSuppliedProductDraft(draft) ? null : (
                  <DataSelect
                    value={draft.unitOfMeasurementSelected}
                    setValue={(next) => {
                      const resolved = typeof next === "function" ? next(draft.unitOfMeasurementSelected) : next;
                      patchDraft({ unitOfMeasurementSelected: resolved as MaterialUnit | null });
                    }}
                    data={
                      draft.materialBaseUnit
                        ? getMaterialUnitSelectOptions(draft.materialBaseUnit, draft.materialUnitConversions, locale)
                        : []
                    }
                    label={translate("Unit", "الوحدة")}
                    placeholder={
                      draft.materialCode
                        ? translate("Choose a unit", "اختر وحدة")
                        : translate("Choose a material first", "اختر مادة أولاً")
                    }
                    disabled={!draft.materialBaseUnit || identityLocked}
                    required
                  />
                )}
              </div>
            )}

            <Textarea
              value={draft.title}
              onChange={(event) => patchDraft({ title: event.currentTarget.value })}
              label={translate("Description", "البيان")}
              placeholder={
                (isMaterialDraft(draft) ? draft.materialTitle : draft.productTitle) ||
                translate("Enter line description", "أدخل بيان البند")
              }
              radius="md"
              autosize
              minRows={2}
            />
            <Textarea
              value={draft.notes}
              onChange={(event) => patchDraft({ notes: event.currentTarget.value })}
              label={translate("Notes", "ملاحظات")}
              placeholder={translate("Enter notes", "أدخل الملاحظات")}
              radius="md"
              autosize
              minRows={1}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumberInput
                value={draft.unitPrice}
                onChange={(value) => patchDraft({ unitPrice: value === "" ? "" : Number(value) })}
                label={translate("Unit price", "سعر الوحدة")}
                placeholder={translate("Enter unit price", "أدخل سعر الوحدة")}
                min={0}
                decimalScale={2}
                allowNegative={false}
                hideControls
                radius="md"
                rightSection={<span className="pe-2 text-xs text-gray-400">{currency}</span>}
              />
              {isMaterialDraft(draft) ? (
                <NumberInput
                  value={draft.quantity}
                  onChange={(value) => updateQuantity(value)}
                  label={translate("Quantity", "الكمية")}
                  placeholder={translate("Enter quantity", "أدخل الكمية")}
                  min={0}
                  decimalScale={6}
                  allowNegative={false}
                  hideControls
                  required
                  radius="md"
                  rightSection={
                    isWarehouseMaterialDraft(draft) && draft.unitOfMeasurementSelected ? (
                      <span className="pe-2 text-xs text-gray-400">
                        {getMaterialUnitLabel(draft.unitOfMeasurementSelected, locale)}
                      </span>
                    ) : undefined
                  }
                />
              ) : (
                <NumberInput
                  value={draft.quantity}
                  onChange={(value) => {
                    if (value === "") return;
                    updateQuantity(value);
                  }}
                  onBlur={() => {
                    if (draft.quantity === "" || Number(draft.quantity) < minQuantity) {
                      updateQuantity(minQuantity);
                    }
                  }}
                  label={translate("Quantity", "الكمية")}
                  placeholder={translate("Enter quantity", "أدخل الكمية")}
                  description={
                    minQuantity > 1
                      ? translate(
                          `Minimum ${minQuantity} because units are in use`,
                          `الحد الأدنى ${minQuantity} لأن وحدات مستخدمة`,
                        )
                      : undefined
                  }
                  min={minQuantity}
                  clampBehavior="strict"
                  allowDecimal={false}
                  allowNegative={false}
                  hideControls
                  required
                  radius="md"
                />
              )}
            </div>

            {isProductDraft(draft) ? (
              <LegacyItemUnitsTable
                item={draft}
                reservedSerials={siblingSerials.serials}
                onChange={(next) => patchDraft(next)}
              />
            ) : null}

            <div className="flex gap-2">
              <Button type="button" onClick={handleClose} variant="light" color="dark" radius="md" fullWidth>
                {translation.cancel}
              </Button>
              <Button type="submit" color="haze" loading={mutation.isPending} radius="md" fullWidth>
                {translate("Save changes", "حفظ التعديلات")}
              </Button>
            </div>

            {error ? <ErrorAlert error={error} /> : null}
          </form>
        )}
      </Modal>

      <ProductDimensionModal
        opened={dimensionModalOpened}
        close={closeDimensionModal}
        productCode={draft?.productCode ?? ""}
        isFirstDimension={(draft?.dimensions.length ?? 0) === 0}
        onCreated={(dimension) => {
          patchDraft((current) => ({
            ...current,
            dimensions: [...current.dimensions, dimension],
            productDimensionId: dimension.id,
          }));
        }}
      />
    </>
  );
}
