"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Checkbox, NumberInput, Table, Textarea, TextInput } from "@mantine/core";
import DatePickerInput from "@/components/ui/date-picker-input";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import LoadingSection from "@/components/ui/sections/loading";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { staleTimes } from "@/lib/constants/stale-times";
import { dateOnlyToTwoPmIso, toDatePickerValue } from "@/lib/helpers/datetime-picker";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type {
  ProductionPlanBatchDetailed,
  ProductionPlanItemAction,
  UpdateProductionPlanItemsDto,
} from "@/types/production-plan";
import type { PlanCellTarget } from "./matrix-columns";

type UnitDraft = {
  id: string;
  action: ProductionPlanItemAction | "";
  notes: string;
  clearFinished: boolean;
};

type MaterialDraft = {
  id: string;
  action: ProductionPlanItemAction | "";
  completedQuantity: number | "";
  notes: string;
};

function itemState(
  item: { completedAt: string | null; cancelledAt: string | null; carriedOverAt: string | null },
  translate: (en: string, ar: string) => string,
) {
  if (item.completedAt) return translate("Completed", "مكتمل");
  if (item.cancelledAt) return translate("Cancelled", "ملغى");
  if (item.carriedOverAt) return translate("Carried over", "مرحّل");
  return translate("Open", "مفتوح");
}

function isOpen(item: { completedAt: string | null; cancelledAt: string | null; carriedOverAt: string | null }) {
  return !item.completedAt && !item.cancelledAt && !item.carriedOverAt;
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
  const canUpdateBatch = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_BATCH);
  const canCarryOver = useHasPermission(PERMISSIONS.CARRY_OVER_PRODUCTION_PLAN_BATCH);
  const canCancel = useHasPermission(PERMISSIONS.CANCEL_PRODUCTION_PLAN_BATCH);
  const canClearFinished = useHasPermission(PERMISSIONS.CLEAR_PRODUCT_UNIT_PRODUCTION_FINISHED_AT);

  const batchQuery = useQuery({
    queryKey: queryKeys.productionPlans.detail(target?.batchId ?? ""),
    queryFn: ({ signal }) => productionPlansApi.getBatch({ privateRequest, id: target!.batchId, signal }),
    enabled: opened && !!target?.batchId,
    staleTime: staleTimes.productionPlans,
  });

  const [unitDrafts, setUnitDrafts] = useState<UnitDraft[]>([]);
  const [materialDrafts, setMaterialDrafts] = useState<MaterialDraft[]>([]);
  const [deliveryDate, setDeliveryDate] = useState<string | null>(null);
  const [currentAction, setCurrentAction] = useState("");
  const [batchNotes, setBatchNotes] = useState("");
  const [carryDate, setCarryDate] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const batch = batchQuery.data;
    if (!batch) return;
    setUnitDrafts(
      batch.items.map((item) => ({
        id: item.id,
        action: "",
        notes: item.notes ?? "",
        clearFinished: false,
      })),
    );
    setMaterialDrafts(
      batch.materialItems.map((item) => ({
        id: item.id,
        action: "",
        completedQuantity: item.completedQuantity ?? "",
        notes: item.notes ?? "",
      })),
    );
    setDeliveryDate(batch.plannedDeliveryDate ? toDatePickerValue(batch.plannedDeliveryDate) : null);
    setCurrentAction(batch.currentAction ?? "");
    setBatchNotes(batch.notes ?? "");
    setCarryDate(null);
    setCancelReason("");
    setError("");
  }, [batchQuery.data]);

  const visibleUnits = useMemo(() => {
    const items = batchQuery.data?.items ?? [];
    if (!target || target.group === "all" || target.group === "products") {
      if (target?.categoryId) return items.filter((item) => item.categoryId === target.categoryId);
      return target?.group === "materials" ? [] : items;
    }
    return [];
  }, [batchQuery.data, target]);

  const visibleMaterials = useMemo(() => {
    const items = batchQuery.data?.materialItems ?? [];
    if (!target || target.group === "all" || target.group === "materials") {
      if (target?.categoryId) return items.filter((item) => item.categoryId === target.categoryId);
      return target?.group === "products" ? [] : items;
    }
    return [];
  }, [batchQuery.data, target]);

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!target) return;
      if (canUpdateBatch) {
        await productionPlansApi.updateBatch({
          privateRequest,
          id: target.batchId,
          dto: {
            plannedDeliveryDate: dateOnlyToTwoPmIso(deliveryDate),
            currentAction: currentAction.trim() || null,
            notes: batchNotes.trim() || null,
          },
        });
      }
      if (canUpdateItems) {
        const dto: UpdateProductionPlanItemsDto = {
          items: unitDrafts.map((draft) => ({
            id: draft.id,
            action: draft.action || null,
            notes: draft.notes.trim() || null,
          })),
          materialItems: materialDrafts.map((draft) => ({
            id: draft.id,
            action: draft.action || null,
            completedQuantity: draft.completedQuantity === "" ? null : Number(draft.completedQuantity),
            notes: draft.notes.trim() || null,
          })),
        };
        await productionPlansApi.updateItems({ privateRequest, id: target.batchId, dto });
      }
      if (canClearFinished) {
        const batch = batchQuery.data;
        for (const draft of unitDrafts) {
          const item = batch?.items.find((row) => row.id === draft.id);
          if (draft.clearFinished && item) {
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

  const carryMutation = useMutation({
    mutationFn: async () => {
      if (!target || !batchQuery.data) return;
      const materialProgress = batchQuery.data.materialItems.filter(isOpen).map((item) => {
        const draft = materialDrafts.find((row) => row.id === item.id);
        const completedQuantity =
          draft?.completedQuantity === "" || draft?.completedQuantity == null
            ? item.completedQuantity
            : Number(draft.completedQuantity);
        if (completedQuantity == null) {
          throw new Error(translate("Enter completed quantity for each open material line.", "أدخل الكمية المكتملة لكل بند مادة مفتوح."));
        }
        return { id: item.id, completedQuantity };
      });
      return await productionPlansApi.carryOver({
        privateRequest,
        id: target.batchId,
        dto: {
          plannedDeliveryDate: dateOnlyToTwoPmIso(carryDate),
          notes: null,
          materialProgress,
        },
      });
    },
    onSuccess: () => {
      invalidate();
      onClose();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!target) return;
      return await productionPlansApi.cancelBatch({
        privateRequest,
        id: target.batchId,
        dto: { cancellationReason: cancelReason.trim() },
      });
    },
    onSuccess: () => {
      invalidate();
      onClose();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  const batch: ProductionPlanBatchDetailed | undefined = batchQuery.data;
  const title = batch
    ? `${batch.reviewNumber} · ${batch.customerName}`
    : translate("Batch items", "بنود الدفعة");

  return (
    <Modal opened={opened} onClose={onClose} title={title} size="90%">
      {batchQuery.isFetching && !batch ? (
        <LoadingSection />
      ) : batchQuery.error && !batch ? (
        <ErrorAlert error={getErrorMessage(locale, batchQuery.error)} />
      ) : (
        <div className="flex max-h-[75vh] flex-col gap-3 overflow-auto text-xs">
          {error ? <ErrorAlert error={error} /> : null}
          {batch ? (
            <>
              <div className="grid gap-2 sm:grid-cols-3">
                <DatePickerInput
                  label={translate("Delivery date", "تاريخ التسليم")}
                  placeholder={translate("Select date", "اختر التاريخ")}
                  value={deliveryDate}
                  onChange={setDeliveryDate}
                  disabled={!canUpdateBatch}
                  size="xs"
                />
                <TextInput
                  label={translate("Current action", "الموقف الحالي")}
                  placeholder={translate("Enter current action", "أدخل الموقف الحالي")}
                  value={currentAction}
                  onChange={(event) => setCurrentAction(event.currentTarget.value)}
                  disabled={!canUpdateBatch}
                  size="xs"
                />
                <TextInput
                  label={translate("Notes", "ملاحظات")}
                  placeholder={translate("Enter notes", "أدخل الملاحظات")}
                  value={batchNotes}
                  onChange={(event) => setBatchNotes(event.currentTarget.value)}
                  disabled={!canUpdateBatch}
                  size="xs"
                />
              </div>

              {visibleUnits.length > 0 ? (
                <Table className="text-xs" horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{translate("Serial", "المسلسل")}</Table.Th>
                      <Table.Th>{translate("Product", "المنتج")}</Table.Th>
                      <Table.Th>{translate("State", "الحالة")}</Table.Th>
                      <Table.Th>{translate("Action", "الإجراء")}</Table.Th>
                      <Table.Th>{translate("Notes", "ملاحظات")}</Table.Th>
                      <Table.Th>{translate("Clear finished", "مسح الانتهاء")}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {visibleUnits.map((item) => {
                      const draft = unitDrafts.find((row) => row.id === item.id);
                      const open = isOpen(item);
                      return (
                        <Table.Tr key={item.id}>
                          <Table.Td className="font-mono">{item.serialNumber}</Table.Td>
                          <Table.Td>{item.productTitle}</Table.Td>
                          <Table.Td>{itemState(item, translate)}</Table.Td>
                          <Table.Td>
                            {open && canUpdateItems ? (
                              <select
                                className="w-full rounded border border-gray-200 bg-white px-1 py-0.5 text-xs"
                                value={draft?.action ?? ""}
                                onChange={(event) =>
                                  setUnitDrafts((rows) =>
                                    rows.map((row) =>
                                      row.id === item.id
                                        ? { ...row, action: event.currentTarget.value as ProductionPlanItemAction | "" }
                                        : row,
                                    ),
                                  )
                                }
                              >
                                <option value="">{translate("Keep open", "إبقاء مفتوح")}</option>
                                <option value="complete">{translate("Complete", "إكمال")}</option>
                                <option value="cancel">{translate("Cancel", "إلغاء")}</option>
                              </select>
                            ) : (
                              ""
                            )}
                          </Table.Td>
                          <Table.Td>
                            {open && canUpdateItems ? (
                              <TextInput
                                size="xs"
                                placeholder={translate("Enter notes", "أدخل الملاحظات")}
                                value={draft?.notes ?? ""}
                                onChange={(event) =>
                                  setUnitDrafts((rows) =>
                                    rows.map((row) => (row.id === item.id ? { ...row, notes: event.currentTarget.value } : row)),
                                  )
                                }
                              />
                            ) : (
                              item.notes || ""
                            )}
                          </Table.Td>
                          <Table.Td>
                            {item.productionFinishedAt && canClearFinished ? (
                              <Checkbox
                                size="xs"
                                checked={draft?.clearFinished ?? false}
                                onChange={(event) =>
                                  setUnitDrafts((rows) =>
                                    rows.map((row) =>
                                      row.id === item.id ? { ...row, clearFinished: event.currentTarget.checked } : row,
                                    ),
                                  )
                                }
                                label={translate("Clear", "مسح")}
                              />
                            ) : item.productionFinishedAt ? (
                              translate("Finished", "منتهٍ")
                            ) : (
                              ""
                            )}
                          </Table.Td>
                        </Table.Tr>
                      );
                    })}
                  </Table.Tbody>
                </Table>
              ) : null}

              {visibleMaterials.length > 0 ? (
                <Table className="text-xs" horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{translate("Material", "المادة")}</Table.Th>
                      <Table.Th>{translate("Planned", "المخطط")}</Table.Th>
                      <Table.Th>{translate("Completed qty", "الكمية المكتملة")}</Table.Th>
                      <Table.Th>{translate("State", "الحالة")}</Table.Th>
                      <Table.Th>{translate("Action", "الإجراء")}</Table.Th>
                      <Table.Th>{translate("Notes", "ملاحظات")}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {visibleMaterials.map((item) => {
                      const draft = materialDrafts.find((row) => row.id === item.id);
                      const open = isOpen(item);
                      return (
                        <Table.Tr key={item.id}>
                          <Table.Td>
                            {item.materialTitle}
                            <span className="ms-1 font-mono text-gray-500">{item.materialCode}</span>
                          </Table.Td>
                          <Table.Td>
                            {item.quantity} {getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}
                          </Table.Td>
                          <Table.Td>
                            {open && canUpdateItems ? (
                              <NumberInput
                                size="xs"
                                min={0}
                                max={item.quantity}
                                placeholder={translate("Enter quantity", "أدخل الكمية")}
                                value={draft?.completedQuantity ?? ""}
                                onChange={(value) =>
                                  setMaterialDrafts((rows) =>
                                    rows.map((row) =>
                                      row.id === item.id ? { ...row, completedQuantity: value === "" ? "" : Number(value) } : row,
                                    ),
                                  )
                                }
                              />
                            ) : (
                              (item.completedQuantity ?? "")
                            )}
                          </Table.Td>
                          <Table.Td>{itemState(item, translate)}</Table.Td>
                          <Table.Td>
                            {open && canUpdateItems ? (
                              <select
                                className="w-full rounded border border-gray-200 bg-white px-1 py-0.5 text-xs"
                                value={draft?.action ?? ""}
                                onChange={(event) =>
                                  setMaterialDrafts((rows) =>
                                    rows.map((row) =>
                                      row.id === item.id
                                        ? { ...row, action: event.currentTarget.value as ProductionPlanItemAction | "" }
                                        : row,
                                    ),
                                  )
                                }
                              >
                                <option value="">{translate("Keep open", "إبقاء مفتوح")}</option>
                                <option value="complete">{translate("Complete", "إكمال")}</option>
                                <option value="cancel">{translate("Cancel", "إلغاء")}</option>
                              </select>
                            ) : (
                              ""
                            )}
                          </Table.Td>
                          <Table.Td>
                            {open && canUpdateItems ? (
                              <TextInput
                                size="xs"
                                placeholder={translate("Enter notes", "أدخل الملاحظات")}
                                value={draft?.notes ?? ""}
                                onChange={(event) =>
                                  setMaterialDrafts((rows) =>
                                    rows.map((row) => (row.id === item.id ? { ...row, notes: event.currentTarget.value } : row)),
                                  )
                                }
                              />
                            ) : (
                              item.notes || ""
                            )}
                          </Table.Td>
                        </Table.Tr>
                      );
                    })}
                  </Table.Tbody>
                </Table>
              ) : null}

              {canCarryOver ? (
                <div className="flex flex-wrap items-end gap-2 rounded-lg bg-gray-50 p-2">
                  <DatePickerInput
                    label={translate("Carry-over delivery date", "تاريخ تسليم الترحيل")}
                    placeholder={translate("Select date", "اختر التاريخ")}
                    value={carryDate}
                    onChange={setCarryDate}
                    size="xs"
                  />
                  <Button
                    size="xs"
                    color="haze"
                    loading={carryMutation.isPending}
                    onClick={() => carryMutation.mutate()}
                  >
                    {translate("Carry over open items", "ترحيل البنود المفتوحة")}
                  </Button>
                </div>
              ) : null}

              {canCancel ? (
                <div className="flex flex-wrap items-end gap-2 rounded-lg bg-clay-50 p-2">
                  <Textarea
                    className="min-w-60 flex-1"
                    label={translate("Cancellation reason", "سبب الإلغاء")}
                    placeholder={translate("Enter reason", "أدخل السبب")}
                    value={cancelReason}
                    onChange={(event) => setCancelReason(event.currentTarget.value)}
                    size="xs"
                    minRows={1}
                  />
                  <Button
                    size="xs"
                    color="clay"
                    loading={cancelMutation.isPending}
                    disabled={!cancelReason.trim()}
                    onClick={() => cancelMutation.mutate()}
                  >
                    {translate("Cancel batch", "إلغاء الدفعة")}
                  </Button>
                </div>
              ) : null}

              <div className="flex justify-end gap-2">
                <Button size="xs" variant="default" onClick={onClose}>
                  {translate("Close", "إغلاق")}
                </Button>
                {canUpdateItems || canUpdateBatch || canClearFinished ? (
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
  );
}
