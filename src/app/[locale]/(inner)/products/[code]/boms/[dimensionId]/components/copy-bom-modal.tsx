"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Chip, Divider } from "@mantine/core";
import { toast } from "sonner";
import Modal from "@/components/ui/modal";
import DataSelect from "@/components/ui/data-select";
import SelectProduct, { type SelectableProduct } from "@/components/global/selections/remote-based/select-product";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import usePrivateRequest from "@/hooks/use-private-request";
import { useI18n } from "@/lib/i18n/hooks";
import productsApi from "@/lib/api/products";
import bomsApi from "@/lib/api/boms";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { getProductBomStatusBadgeColor, getProductBomStatusLabel } from "@/lib/constants/enums/product-bom-status";
import {
  compareProductionSubDepartments,
  getProductionSubDepartmentLabel,
  type ProductionSubDepartment,
} from "@/lib/constants/enums/production-sub-departments";
import { PRODUCT_SOURCE_TYPES } from "@/lib/constants/enums/product-source-types";

type CopyBomModalProps = {
  opened: boolean;
  onClose: () => void;
  targetDimensionId: string;
  targetProductCode: string;
};

type DepartmentSummary = {
  department: ProductionSubDepartment | null;
  count: number;
};

export default function CopyBomModal({ opened, onClose, targetDimensionId, targetProductCode }: CopyBomModalProps) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [selectedProductCode, setSelectedProductCode] = useState<string | null>(targetProductCode);
  const [selectedProduct, setSelectedProduct] = useState<SelectableProduct | null>(null);
  const [selectedSourceDimensionId, setSelectedSourceDimensionIdState] = useState<string | null>(null);
  const [selectedDepartments, setSelectedDepartments] = useState<ProductionSubDepartment[] | null>(null);

  function setSelectedSourceDimensionId(next: React.SetStateAction<string | null>) {
    setSelectedSourceDimensionIdState(next);
    setSelectedDepartments(null);
  }

  const dimensionsQuery = useQuery({
    queryKey: queryKeys.products.dimensions(selectedProductCode ?? ""),
    queryFn: ({ signal }) => productsApi.listDimensions({ privateRequest, code: selectedProductCode!, signal }),
    staleTime: staleTimes.products,
    enabled: opened && !!selectedProductCode,
  });

  const sourceProductQuery = useQuery({
    queryKey: queryKeys.products.detail(selectedProductCode ?? ""),
    queryFn: ({ signal }) => productsApi.get({ privateRequest, code: selectedProductCode!, signal }),
    staleTime: staleTimes.products,
    enabled: opened && !!selectedProductCode,
  });

  const sourceBomQuery = useQuery({
    queryKey: queryKeys.boms.detail(selectedSourceDimensionId ?? ""),
    queryFn: ({ signal }) => bomsApi.getByDimension({ privateRequest, dimensionId: selectedSourceDimensionId!, signal }),
    staleTime: staleTimes.boms,
    enabled: opened && !!selectedSourceDimensionId,
  });

  const copyMutation = useMutation({
    mutationFn: () =>
      bomsApi.copyFrom({
        privateRequest,
        dimensionId: targetDimensionId,
        dto: {
          sourceDimensionId: selectedSourceDimensionId!,
          productionSubDepartments: copiesAllDepartments ? undefined : effectiveDepartments,
        },
      }),
    onSuccess: async (items) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.boms.detail(targetDimensionId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success(
        translate(`Copied ${items.length} BOM items successfully.`, `تم نسخ ${items.length} من بنود قائمة المواد بنجاح.`),
      );
      onClose();
    },
  });

  const selectedProductSourceType = selectedProduct?.sourceType ?? sourceProductQuery.data?.sourceType ?? null;
  const selectedProductIsManufactured = selectedProductSourceType === PRODUCT_SOURCE_TYPES.MANUFACTURED;
  const availableDimensions = useMemo(
    () => (dimensionsQuery.data ?? []).filter((dimension) => dimension.id !== targetDimensionId),
    [dimensionsQuery.data, targetDimensionId],
  );

  const dimensionData = useMemo(
    () =>
      availableDimensions.map((dimension) => ({
        value: dimension.id,
        label: formatDimensionLabelText(dimension, translation.productDimensionUnit),
      })),
    [availableDimensions, translation.productDimensionUnit],
  );

  const selectedSourceDimension = useMemo(
    () => availableDimensions.find((dimension) => dimension.id === selectedSourceDimensionId) ?? null,
    [availableDimensions, selectedSourceDimensionId],
  );

  const sourceItems = useMemo(() => sourceBomQuery.data?.standardBoms ?? [], [sourceBomQuery.data]);
  const departmentSummaries = useMemo((): DepartmentSummary[] => {
    const grouped = new Map<ProductionSubDepartment | null, number>();

    for (const item of sourceItems) {
      const department = item.productionSubDepartment ?? null;
      grouped.set(department, (grouped.get(department) ?? 0) + 1);
    }

    return Array.from(grouped.entries())
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => compareProductionSubDepartments(a.department, b.department));
  }, [sourceItems]);

  const namedDepartmentSummaries = useMemo(
    () => departmentSummaries.filter((summary) => summary.department !== null),
    [departmentSummaries],
  );
  const uncategorizedCount = departmentSummaries.find((summary) => summary.department === null)?.count ?? 0;
  const namedDepartments = useMemo(
    () => namedDepartmentSummaries.map((summary) => summary.department as ProductionSubDepartment),
    [namedDepartmentSummaries],
  );

  // null means every department (the default); uncategorized lines are copied only in that case.
  const effectiveDepartments = selectedDepartments ?? namedDepartments;
  const copiesAllDepartments = effectiveDepartments.length === namedDepartments.length;
  const itemsToCopy = useMemo(
    () =>
      copiesAllDepartments
        ? sourceItems
        : sourceItems.filter(
            (item) => item.productionSubDepartment !== null && effectiveDepartments.includes(item.productionSubDepartment),
          ),
    [copiesAllDepartments, effectiveDepartments, sourceItems],
  );
  const retiredCopyCount = itemsToCopy.filter((item) => item.noLongerUsed).length;
  const activeCopyCount = itemsToCopy.length - retiredCopyCount;

  const dimensionsError = dimensionsQuery.error ? getErrorMessage(locale, dimensionsQuery.error) : "";
  const sourceBomError = sourceBomQuery.error ? getErrorMessage(locale, sourceBomQuery.error) : "";
  const copyError = copyMutation.error ? getErrorMessage(locale, copyMutation.error) : "";

  const canSubmit =
    !!selectedProductCode &&
    !!selectedSourceDimensionId &&
    selectedProductIsManufactured &&
    itemsToCopy.length > 0 &&
    !copyMutation.isPending;

  function handleProductCodeChange(next: React.SetStateAction<string | null>) {
    const resolved = typeof next === "function" ? next(selectedProductCode) : next;
    setSelectedProductCode(resolved);
    setSelectedSourceDimensionId(null);
    if (!resolved) setSelectedProduct(null);
  }

  function handleClose() {
    if (copyMutation.isPending) return;
    copyMutation.reset();
    onClose();
  }

  return (
    <Modal opened={opened} onClose={handleClose} title={translate("Copy BOM", "نسخ قائمة مواد")} size="lg">
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-6 text-gray-600">
          {translate(
            "Copy BOM lines from another product dimension into this empty dimension, including retired lines and legacy quantities. You can limit the copy to specific production departments.",
            "انسخ بنود قائمة المواد من مقاس منتج آخر إلى هذا المقاس الفارغ، بما في ذلك البنود المتوقفة والكميات القديمة. يمكنك حصر النسخ في أقسام إنتاج محددة.",
          )}
        </p>

        <SelectProduct
          label={translate("Source product", "المنتج المصدر")}
          placeholder={translate("Select a product", "اختر منتجاً")}
          value={selectedProductCode}
          setValue={handleProductCodeChange}
          onProductSelect={setSelectedProduct}
          withBrowseModal
        />

        {selectedProduct && !selectedProductIsManufactured ? (
          <div className="border-ochre-200 bg-ochre-50 text-ochre-800 rounded-xl border px-3 py-2 text-sm">
            {translate(
              "Only manufactured products can be used as a BOM source.",
              "يمكن استخدام المنتجات المصنعة فقط كمصدر لقائمة المواد.",
            )}
          </div>
        ) : null}

        {dimensionsQuery.isFetching ? (
          <LoadingSection message={translate("Loading dimensions", "جاري تحميل المقاسات")} />
        ) : dimensionsError ? (
          <ErrorSection
            errorTitle={translate("Could not load dimensions", "تعذر تحميل المقاسات")}
            errorMessage={dimensionsError}
            button={{ text: translate("Retry", "إعادة المحاولة"), onClick: () => dimensionsQuery.refetch() }}
          />
        ) : (
          <>
            <DataSelect
              label={translate("Source dimension", "المقاس المصدر")}
              placeholder={translate("Select a dimension", "اختر مقاساً")}
              value={selectedSourceDimensionId}
              setValue={setSelectedSourceDimensionId}
              data={dimensionData}
              clearable
              disabled={!selectedProductCode || !selectedProductIsManufactured || availableDimensions.length === 0}
              nothingFoundMessage={translate("No dimensions available", "لا توجد مقاسات متاحة")}
              renderOption={({ option }) => {
                const dimension = availableDimensions.find((item) => item.id === option.value);
                if (!dimension) return option.label;

                return (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-gray-800">{option.label}</div>
                      <div className="text-xs text-gray-500">
                        {dimension.isStandard ? translate("Standard", "نمطي") : translate("Non-standard", "غير نمطي")}
                      </div>
                    </div>
                    <Badge size="sm" variant="light" color={getProductBomStatusBadgeColor(dimension.bomStatus)}>
                      {getProductBomStatusLabel(dimension.bomStatus, locale)}
                    </Badge>
                  </div>
                );
              }}
            />

            {!selectedProductCode ? null : availableDimensions.length === 0 ? (
              <EmptySection
                message={translate(
                  "No other dimensions are available on this product.",
                  "لا توجد مقاسات أخرى متاحة لهذا المنتج.",
                )}
              />
            ) : null}
          </>
        )}

        {selectedSourceDimensionId ? (
          sourceBomQuery.isFetching ? (
            <LoadingSection message={translate("Loading source BOM", "جاري تحميل قائمة المواد المصدر")} />
          ) : sourceBomError ? (
            <ErrorSection
              errorTitle={translate("Could not load the source BOM", "تعذر تحميل قائمة المواد المصدر")}
              errorMessage={sourceBomError}
              button={{ text: translate("Retry", "إعادة المحاولة"), onClick: () => sourceBomQuery.refetch() }}
            />
          ) : selectedSourceDimension ? (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-semibold text-gray-900">
                    {sourceBomQuery.data?.product.title ?? translate("Selected BOM", "قائمة المواد المحددة")}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {formatDimensionLabelText(selectedSourceDimension, translation.productDimensionUnit)}
                  </p>
                </div>
                <Badge size="lg" variant="light" color={getProductBomStatusBadgeColor(selectedSourceDimension.bomStatus)}>
                  {getProductBomStatusLabel(selectedSourceDimension.bomStatus, locale)}
                </Badge>
              </div>

              <Divider className="my-3" />

              {sourceItems.length === 0 ? (
                <EmptySection
                  message={translate(
                    "This source dimension has no BOM lines to copy.",
                    "لا يحتوي هذا المقاس المصدر على بنود قائمة مواد لنسخها.",
                  )}
                />
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="text-sm font-medium text-gray-700">
                    {translate(
                      `${itemsToCopy.length} lines will be copied (${activeCopyCount} active, ${retiredCopyCount} retired).`,
                      `سيتم نسخ ${itemsToCopy.length} بنداً (${activeCopyCount} فعال، ${retiredCopyCount} متوقف).`,
                    )}
                  </div>
                  <div className="text-xs text-gray-500">
                    {translate("Production departments to copy", "أقسام الإنتاج المراد نسخها")}
                  </div>
                  <Chip.Group
                    multiple
                    value={effectiveDepartments}
                    onChange={(value) => setSelectedDepartments(value as ProductionSubDepartment[])}
                  >
                    <div className="flex flex-wrap gap-2">
                      {namedDepartmentSummaries.map(({ department, count }) => (
                        <Chip key={department} value={department!} color="haze" variant="light" size="xs">
                          {getProductionSubDepartmentLabel(department!, locale)} ({count})
                        </Chip>
                      ))}
                    </div>
                  </Chip.Group>
                  {uncategorizedCount > 0 ? (
                    <div className="text-xs text-gray-500">
                      {translate(
                        `${uncategorizedCount} uncategorized lines are copied only when all departments are selected.`,
                        `يتم نسخ ${uncategorizedCount} من البنود غير المصنفة فقط عند تحديد جميع الأقسام.`,
                      )}
                    </div>
                  ) : null}
                  {itemsToCopy.length === 0 ? (
                    <div className="text-ochre-700 text-xs">
                      {translate("Select at least one department.", "اختر قسماً واحداً على الأقل.")}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null
        ) : null}

        {copyError ? (
          <div className="border-clay-200 bg-clay-50 text-clay-800 rounded-xl border px-3 py-2 text-sm">{copyError}</div>
        ) : null}

        <div className="flex gap-3">
          <Button variant="light" color="dark" radius="md" onClick={handleClose} disabled={copyMutation.isPending} fullWidth>
            {translate("Cancel", "إلغاء")}
          </Button>
          <Button
            color="haze"
            radius="md"
            onClick={() => copyMutation.mutate()}
            loading={copyMutation.isPending}
            disabled={!canSubmit}
            fullWidth
          >
            {translate("Copy BOM", "نسخ قائمة المواد")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
