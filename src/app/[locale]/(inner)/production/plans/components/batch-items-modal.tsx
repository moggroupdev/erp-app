"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Checkbox, Menu, NumberInput, Table, TextInput } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Ban, Forward } from "lucide-react";
import ActionsMenu from "@/components/ui/actions-menu";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import LoadingSection from "@/components/ui/sections/loading";
import NoResultsSection from "@/components/ui/sections/no-results";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import { useI18n } from "@/lib/i18n/hooks";
import type {
  ProductionPlanBatchDetailed,
  ProductionPlanItemAction,
  UpdateProductionPlanItemsDto,
} from "@/types/production-plan";
import BatchCancellationDetails from "./batch-cancellation-details";
import CancelBatchModal from "./cancel-batch-modal";
import CarryOverBatchModal from "./carry-over-batch-modal";
import type { PlanCellTarget } from "./matrix-columns";
import PlanModalHeading from "./plan-modal-heading";
import {
  countGroupResults,
  filterMaterialGroups,
  filterProductGroups,
  groupMaterials,
  groupUnits,
} from "./plan-item-groups";
import {
  CELL_INPUT_STYLES,
  focusCellInput,
  INPUT_CELL_CLASS_NAME,
  PlanItemSearch,
  PlanMaterialLabel,
  PlanProductHeading,
  TABLE_CLASS_NAME,
} from "./plan-item-parts";

type DraftAction = ProductionPlanItemAction | "";

type UnitDraft = {
  action: DraftAction;
  notes: string;
  clearFinished: boolean;
};

type MaterialDraft = {
  action: DraftAction;
  completedQuantity: number | "";
  notes: string;
};

type ItemTimestamps = { completedAt: string | null; cancelledAt: string | null; carriedOverAt: string | null };

const ITEMS_TABLE_CLASS_NAME = `${TABLE_CLASS_NAME} min-w-160`;
const SELECT_CELL_CLASS_NAME = "transition-colors focus-within:bg-teal-50/60";

function itemState(item: ItemTimestamps, translate: (en: string, ar: string) => string) {
  if (item.completedAt) return translate("Completed", "مكتمل");
  if (item.cancelledAt) return translate("Cancelled", "ملغى");
  if (item.carriedOverAt) return translate("Carried over", "مرحّل");
  return translate("Open", "مفتوح");
}

function isOpen(item: ItemTimestamps) {
  return !item.completedAt && !item.cancelledAt && !item.carriedOverAt;
}

/** `value` is null when the covered items have different actions. */
function ActionSelect({
  value,
  onChange,
  label,
  className,
}: {
  value: DraftAction | null;
  onChange: (action: DraftAction) => void;
  label: string;
  className: string;
}) {
  const { translate } = useI18n();
  return (
    <select
      className={`cursor-pointer text-xs outline-none ${className}`}
      aria-label={label}
      value={value ?? "mixed"}
      onChange={(event) => onChange(event.currentTarget.value as DraftAction)}
    >
      {value === null ? (
        <option value="mixed" disabled>
          {translate("Mixed", "متعدد")}
        </option>
      ) : null}
      <option value="">{translate("Keep open", "إبقاء مفتوح")}</option>
      <option value="complete">{translate("Complete", "إكمال")}</option>
      <option value="cancel">{translate("Cancel", "إلغاء")}</option>
    </select>
  );
}

export default function BatchItemsModal({
  opened,
  target,
  onClose,
}: {
  opened: boolean;
  target: PlanCellTarget | null;
  onClose: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const canUpdateItems = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_ITEMS);
  const canCarryOver = useHasPermission(PERMISSIONS.CARRY_OVER_PRODUCTION_PLAN_BATCH);
  const canCancel = useHasPermission(PERMISSIONS.CANCEL_PRODUCTION_PLAN_BATCH);
  const canClearFinished = useHasPermission(PERMISSIONS.CLEAR_PRODUCT_UNIT_PRODUCTION_FINISHED_AT);
  const isLargeScreen = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });

  const batchQuery = useQuery({
    queryKey: queryKeys.productionPlans.detail(target?.batchId ?? ""),
    queryFn: ({ signal }) => productionPlansApi.getBatch({ privateRequest, id: target!.batchId, signal }),
    enabled: opened && !!target?.batchId,
    staleTime: staleTimes.productionPlans,
  });

  const [unitDrafts, setUnitDrafts] = useState<Record<string, UnitDraft>>({});
  const [materialDrafts, setMaterialDrafts] = useState<Record<string, MaterialDraft>>({});
  const [itemSearch, setItemSearch] = useState("");
  const [error, setError] = useState("");
  const [carryOpened, setCarryOpened] = useState(false);
  const [cancelOpened, setCancelOpened] = useState(false);

  useEffect(() => {
    if (!opened) {
      setItemSearch("");
      setCarryOpened(false);
      setCancelOpened(false);
    }
  }, [opened]);

  // `opened` is a dependency so edits abandoned by closing do not reappear from the cached batch.
  useEffect(() => {
    const batch = batchQuery.data;
    if (!opened || !batch) return;
    setUnitDrafts(
      Object.fromEntries(
        batch.items.map((item) => [item.id, { action: "", notes: item.notes ?? "", clearFinished: false }]),
      ),
    );
    setMaterialDrafts(
      Object.fromEntries(
        batch.materialItems.map((item) => [
          item.id,
          { action: "", completedQuantity: item.completedQuantity ?? "", notes: item.notes ?? "" },
        ]),
      ),
    );
    setError("");
  }, [batchQuery.data, opened]);

  const productGroups = useMemo(() => {
    if (target?.group === "materials") return [];
    const items = batchQuery.data?.items ?? [];
    return groupUnits(target?.categoryId ? items.filter((item) => item.categoryId === target.categoryId) : items);
  }, [batchQuery.data, target]);

  const materialGroups = useMemo(() => {
    if (target?.group === "products") return [];
    const items = batchQuery.data?.materialItems ?? [];
    return groupMaterials(target?.categoryId ? items.filter((item) => item.categoryId === target.categoryId) : items);
  }, [batchQuery.data, target]);

  const normalizedItemQuery = normalizeSearchText(itemSearch);
  const visibleProductGroups = useMemo(
    () => filterProductGroups(productGroups, normalizedItemQuery),
    [normalizedItemQuery, productGroups],
  );
  const visibleMaterialGroups = useMemo(
    () => filterMaterialGroups(materialGroups, normalizedItemQuery),
    [materialGroups, normalizedItemQuery],
  );
  const visibleResultCount = countGroupResults(visibleProductGroups, visibleMaterialGroups);
  const hasItems = productGroups.length > 0 || materialGroups.length > 0;

  function patchUnits(ids: string[], patch: Partial<UnitDraft>) {
    setUnitDrafts((current) => {
      const next = { ...current };
      for (const id of ids) next[id] = { ...next[id], ...patch };
      return next;
    });
  }

  function patchMaterial(id: string, patch: Partial<MaterialDraft>) {
    setMaterialDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
  }

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const batch = batchQuery.data;
      if (!target || !batch) return;
      if (canUpdateItems) {
        // The server rejects changes to closed items, so only open ones are sent.
        const dto: UpdateProductionPlanItemsDto = {
          items: batch.items.filter(isOpen).map((item) => {
            const draft = unitDrafts[item.id];
            return { id: item.id, action: draft.action || null, notes: draft.notes.trim() || null };
          }),
          materialItems: batch.materialItems.filter(isOpen).map((item) => {
            const draft = materialDrafts[item.id];
            return {
              id: item.id,
              action: draft.action || null,
              completedQuantity: draft.completedQuantity === "" ? null : Number(draft.completedQuantity),
              notes: draft.notes.trim() || null,
            };
          }),
        };
        if (dto.items.length > 0 || dto.materialItems.length > 0) {
          await productionPlansApi.updateItems({ privateRequest, id: target.batchId, dto });
        }
      }
      if (canClearFinished) {
        for (const item of batch.items) {
          if (unitDrafts[item.id]?.clearFinished) {
            await productionPlansApi.clearProductionFinished({ privateRequest, productUnitId: item.productUnitId });
          }
        }
      }
    },
    onSuccess: () => {
      invalidate();
      onClose();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  const batch: ProductionPlanBatchDetailed | undefined = batchQuery.data;
  const hasOpenItems = !!batch && [...batch.items, ...batch.materialItems].some(isOpen);
  const nestedOpened = carryOpened || cancelOpened;
  const showBatchActions = !!batch && hasOpenItems && (canCarryOver || canCancel);
  const canSave =
    (canUpdateItems && hasOpenItems) || (canClearFinished && !!batch?.items.some((item) => item.productionFinishedAt));
  return (
    <>
      <Modal
        opened={opened}
        onClose={onClose}
        closeOnEscape={!nestedOpened}
        title={
          <PlanModalHeading
            title={translate("Batch items", "بنود الدفعة")}
            reviewNumber={batch?.reviewNumber}
            customerName={batch?.customerName}
            categoryTitle={target?.categoryTitle}
            action={
              showBatchActions ? (
                <ActionsMenu>
                  {canCarryOver ? (
                    <Menu.Item leftSection={<Forward size={14} />} onClick={() => setCarryOpened(true)}>
                      {translate("Carry over", "ترحيل")}
                    </Menu.Item>
                  ) : null}
                  {canCarryOver && canCancel ? <Menu.Divider /> : null}
                  {canCancel ? (
                    <Menu.Item color="clay" leftSection={<Ban size={14} />} onClick={() => setCancelOpened(true)}>
                      {translate("Cancel batch", "إلغاء الدفعة")}
                    </Menu.Item>
                  ) : null}
                </ActionsMenu>
              ) : null
            }
          />
        }
        size={isLargeScreen ? "75%" : "90%"}
        fitViewport
      >
        {batchQuery.isFetching && !batch ? (
          <LoadingSection />
        ) : batchQuery.error && !batch ? (
          <ErrorAlert error={getErrorMessage(locale, batchQuery.error)} />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3 text-xs">
            {error ? (
              <div className="shrink-0">
                <ErrorAlert error={error} />
              </div>
            ) : null}
            {batch ? (
              <>
                {batch.cancelledAt ? (
                  <div className="shrink-0">
                    <BatchCancellationDetails
                      cancellation={{
                        cancelledAt: batch.cancelledAt,
                        cancellationReason: batch.cancellationReason,
                        cancelledByUser: batch.cancelledByUser,
                      }}
                    />
                  </div>
                ) : null}

                {hasItems ? (
                  <div className="shrink-0">
                    <PlanItemSearch value={itemSearch} onChange={setItemSearch} resultCount={visibleResultCount} />
                  </div>
                ) : null}

                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
                  {normalizedItemQuery && visibleResultCount === 0 ? (
                    <NoResultsSection
                      keyword={itemSearch.trim()}
                      button={{ text: translate("Clear search", "مسح البحث"), onClick: () => setItemSearch("") }}
                      className="p-6"
                    />
                  ) : null}

                  {visibleProductGroups.length > 0 ? (
                    <section className="flex flex-col gap-4">
                      {visibleProductGroups.map((category) => {
                        const categoryUnits = category.products.flatMap((product) => product.units);
                        const categoryOpenCount = categoryUnits.filter(isOpen).length;
                        return (
                          <div key={category.categoryId} className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-gray-50 px-2 py-1.5">
                              <span className="font-semibold text-gray-800">{category.categoryTitle}</span>
                              <span className="text-gray-500">
                                {translate(
                                  `${categoryOpenCount}/${categoryUnits.length} open`,
                                  `${categoryOpenCount}/${categoryUnits.length} مفتوحة`,
                                )}
                              </span>
                            </div>
                            {category.products.map((product) => {
                              const openCount = product.allUnits.filter(isOpen).length;
                              const visibleOpenIds = product.units.filter(isOpen).map((unit) => unit.id);
                              const visibleActions = new Set(visibleOpenIds.map((id) => unitDrafts[id]?.action ?? ""));
                              const closed = openCount === 0;
                              return (
                                <div
                                  key={product.contractItemId}
                                  className={`overflow-hidden rounded-lg border border-gray-100 ${closed ? "bg-gray-50/60" : "bg-white"}`}
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 px-2.5 py-2.5">
                                    <PlanProductHeading
                                      product={product}
                                      muted={closed}
                                      meta={
                                        product.unitsFiltered
                                          ? translate(
                                              `${product.units.length} of ${product.allUnits.length} units match`,
                                              `${product.units.length} من ${product.allUnits.length} وحدات مطابقة`,
                                            )
                                          : translate(
                                              `${openCount}/${product.allUnits.length} units open`,
                                              `${openCount}/${product.allUnits.length} وحدة مفتوحة`,
                                            )
                                      }
                                    />
                                    {closed ? (
                                      <Badge size="xs" variant="light" color="gray" className="normal-case">
                                        {translate("Closed", "مغلق")}
                                      </Badge>
                                    ) : canUpdateItems && visibleOpenIds.length > 0 ? (
                                      <div className="flex items-center gap-1.5 text-gray-600">
                                        <span>{translate("Apply to all", "تطبيق على الكل")}</span>
                                        <ActionSelect
                                          className="rounded border border-gray-200 bg-white px-1 py-0.5 focus:border-gray-400"
                                          label={translate(
                                            `Action for all open units of ${product.productTitle}`,
                                            `إجراء لكل الوحدات المفتوحة من ${product.productTitle}`,
                                          )}
                                          value={visibleActions.size === 1 ? [...visibleActions][0] : null}
                                          onChange={(action) => patchUnits(visibleOpenIds, { action })}
                                        />
                                      </div>
                                    ) : null}
                                  </div>
                                  <div className="overflow-x-auto">
                                    <Table
                                      className={ITEMS_TABLE_CLASS_NAME}
                                      horizontalSpacing="xs"
                                      verticalSpacing={4}
                                      withColumnBorders
                                    >
                                      <Table.Thead>
                                        <Table.Tr>
                                          <Table.Th className="w-[24%]">{translate("Serial", "المسلسل")}</Table.Th>
                                          <Table.Th className="w-[13%]">{translate("Status", "الحالة")}</Table.Th>
                                          <Table.Th className="w-[18%]">{translate("Action", "الإجراء")}</Table.Th>
                                          <Table.Th>{translate("Notes", "ملاحظات")}</Table.Th>
                                          <Table.Th className="w-[17%]">
                                            {translate("Clear finished", "مسح الانتهاء")}
                                          </Table.Th>
                                        </Table.Tr>
                                      </Table.Thead>
                                      <Table.Tbody>
                                        {product.units.map((item) => {
                                          const draft = unitDrafts[item.id];
                                          const editable = isOpen(item) && canUpdateItems;
                                          return (
                                            <Table.Tr
                                              key={item.id}
                                              className={isOpen(item) ? "text-gray-700" : "bg-gray-50/60 text-gray-500"}
                                            >
                                              <Table.Td className="font-mono">{item.serialNumber}</Table.Td>
                                              <Table.Td>{itemState(item, translate)}</Table.Td>
                                              <Table.Td className={editable ? SELECT_CELL_CLASS_NAME : undefined}>
                                                {editable ? (
                                                  <ActionSelect
                                                    className="w-full bg-transparent"
                                                    label={translate(
                                                      `Action for ${item.serialNumber}`,
                                                      `إجراء ${item.serialNumber}`,
                                                    )}
                                                    value={draft?.action ?? ""}
                                                    onChange={(action) => patchUnits([item.id], { action })}
                                                  />
                                                ) : null}
                                              </Table.Td>
                                              <Table.Td
                                                className={editable ? INPUT_CELL_CLASS_NAME : undefined}
                                                onClick={editable ? focusCellInput : undefined}
                                              >
                                                {editable ? (
                                                  <TextInput
                                                    variant="unstyled"
                                                    radius={0}
                                                    styles={CELL_INPUT_STYLES}
                                                    placeholder={translate("Enter notes", "أدخل الملاحظات")}
                                                    aria-label={translate(
                                                      `Notes for ${item.serialNumber}`,
                                                      `ملاحظات ${item.serialNumber}`,
                                                    )}
                                                    value={draft?.notes ?? ""}
                                                    onChange={(event) =>
                                                      patchUnits([item.id], { notes: event.currentTarget.value })
                                                    }
                                                  />
                                                ) : (
                                                  item.notes
                                                )}
                                              </Table.Td>
                                              <Table.Td>
                                                {item.productionFinishedAt && canClearFinished ? (
                                                  <Checkbox
                                                    size="xs"
                                                    color="haze"
                                                    checked={draft?.clearFinished ?? false}
                                                    onChange={(event) =>
                                                      patchUnits([item.id], { clearFinished: event.currentTarget.checked })
                                                    }
                                                    label={translate("Clear", "مسح")}
                                                  />
                                                ) : item.productionFinishedAt ? (
                                                  translate("Finished", "منتهٍ")
                                                ) : null}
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
                      {visibleMaterialGroups.map((category) => {
                        const categoryOpenCount = category.lines.filter(isOpen).length;
                        return (
                          <div key={category.categoryId} className="overflow-hidden rounded-lg border border-gray-100">
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 px-2 py-1.5">
                              <span className="font-semibold text-gray-800">{category.categoryTitle}</span>
                              <span className="text-gray-500">
                                {translate(
                                  `${categoryOpenCount}/${category.lines.length} open`,
                                  `${categoryOpenCount}/${category.lines.length} مفتوحة`,
                                )}
                              </span>
                            </div>
                            <div className="overflow-x-auto">
                              <Table
                                className={ITEMS_TABLE_CLASS_NAME}
                                horizontalSpacing="xs"
                                verticalSpacing={4}
                                withColumnBorders
                              >
                                <Table.Thead>
                                  <Table.Tr>
                                    <Table.Th className="w-[30%]">{translate("Material", "المادة")}</Table.Th>
                                    <Table.Th className="w-[11%]">{translate("Planned", "المخطط")}</Table.Th>
                                    <Table.Th className="w-[15%]">{translate("Completed qty", "الكمية المكتملة")}</Table.Th>
                                    <Table.Th className="w-[11%]">{translate("Status", "الحالة")}</Table.Th>
                                    <Table.Th className="w-[16%]">{translate("Action", "الإجراء")}</Table.Th>
                                    <Table.Th>{translate("Notes", "ملاحظات")}</Table.Th>
                                  </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                  {category.lines.map((item) => {
                                    const draft = materialDrafts[item.id];
                                    const editable = isOpen(item) && canUpdateItems;
                                    return (
                                      <Table.Tr
                                        key={item.id}
                                        className={isOpen(item) ? "text-gray-700" : "bg-gray-50/60 text-gray-500"}
                                      >
                                        <Table.Td>
                                          <PlanMaterialLabel line={item} />
                                        </Table.Td>
                                        <Table.Td>
                                          {formatQuantity(item.quantity)}{" "}
                                          {getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}
                                        </Table.Td>
                                        <Table.Td
                                          className={editable ? INPUT_CELL_CLASS_NAME : undefined}
                                          onClick={editable ? focusCellInput : undefined}
                                        >
                                          {editable ? (
                                            <NumberInput
                                              variant="unstyled"
                                              radius={0}
                                              hideControls
                                              styles={CELL_INPUT_STYLES}
                                              min={0}
                                              max={item.quantity}
                                              placeholder={translate("Enter quantity", "أدخل الكمية")}
                                              aria-label={translate(
                                                `Completed quantity for ${item.materialTitle}`,
                                                `الكمية المكتملة من ${item.materialTitle}`,
                                              )}
                                              value={draft?.completedQuantity ?? ""}
                                              onChange={(value) =>
                                                patchMaterial(item.id, {
                                                  completedQuantity: value === "" ? "" : Number(value),
                                                })
                                              }
                                            />
                                          ) : item.completedQuantity != null ? (
                                            formatQuantity(item.completedQuantity)
                                          ) : null}
                                        </Table.Td>
                                        <Table.Td>{itemState(item, translate)}</Table.Td>
                                        <Table.Td className={editable ? SELECT_CELL_CLASS_NAME : undefined}>
                                          {editable ? (
                                            <ActionSelect
                                              className="w-full bg-transparent"
                                              label={translate(
                                                `Action for ${item.materialTitle}`,
                                                `إجراء ${item.materialTitle}`,
                                              )}
                                              value={draft?.action ?? ""}
                                              onChange={(action) => patchMaterial(item.id, { action })}
                                            />
                                          ) : null}
                                        </Table.Td>
                                        <Table.Td
                                          className={editable ? INPUT_CELL_CLASS_NAME : undefined}
                                          onClick={editable ? focusCellInput : undefined}
                                        >
                                          {editable ? (
                                            <TextInput
                                              variant="unstyled"
                                              radius={0}
                                              styles={CELL_INPUT_STYLES}
                                              placeholder={translate("Enter notes", "أدخل الملاحظات")}
                                              aria-label={translate(
                                                `Notes for ${item.materialTitle}`,
                                                `ملاحظات ${item.materialTitle}`,
                                              )}
                                              value={draft?.notes ?? ""}
                                              onChange={(event) =>
                                                patchMaterial(item.id, { notes: event.currentTarget.value })
                                              }
                                            />
                                          ) : (
                                            item.notes
                                          )}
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
                    </section>
                  ) : null}
                </div>

                <span className="block shrink-0 text-start text-xs text-gray-500">
                  {translate(
                    `This batch was created on ${formatDateAndTime(batch.createdAt, locale)} by ${batch.createdByUser?.name ?? "-"}.`,
                    `تم إنشاء هذه الدفعة في ${formatDateAndTime(batch.createdAt, locale)} عن طريق ${batch.createdByUser?.name ?? "-"}.`,
                  )}
                </span>

                <div className="flex shrink-0 justify-end gap-2">
                  <Button size="xs" variant="default" onClick={onClose}>
                    {translate("Close", "إغلاق")}
                  </Button>
                  {canSave ? (
                    <Button size="xs" color="haze" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                      {translate("Save changes", "حفظ التغييرات")}
                    </Button>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        )}
      </Modal>
      <CarryOverBatchModal
        opened={carryOpened}
        batch={batch ?? null}
        onClose={() => setCarryOpened(false)}
        onCompleted={() => {
          setCarryOpened(false);
          onClose();
        }}
      />
      <CancelBatchModal
        opened={cancelOpened}
        batch={batch ?? null}
        onClose={() => setCancelOpened(false)}
        onCompleted={() => {
          setCancelOpened(false);
          onClose();
        }}
      />
    </>
  );
}
