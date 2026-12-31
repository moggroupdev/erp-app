"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, Divider, Menu, Table } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Ban, CheckCircle2, CircleDot, Forward, Lock, XCircle, type LucideIcon } from "lucide-react";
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
import { getSemanticStatusColors, type SemanticStatus } from "@/lib/constants/status-colors";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import { useI18n } from "@/lib/i18n/hooks";
import type {
  ProductionPlanBatchDetailed,
  ProductionPlanBatchMaterialItem,
  ProductionPlanBatchUnitItem,
} from "@/types/production-plan";
import BatchCancellationDetails from "./batch-cancellation-details";
import CancelBatchModal from "./cancel-batch-modal";
import CarryOverBatchModal from "./carry-over-batch-modal";
import ConfirmItemActionModal, { type ItemActionTarget } from "./confirm-item-action-modal";
import type { PlanCellTarget } from "./matrix-columns";
import PlanModalHeading from "./plan-modal-heading";
import SetMaterialQuantityModal, { type MaterialQuantityTarget } from "./set-material-quantity-modal";
import {
  countGroupResults,
  filterMaterialGroups,
  filterProductGroups,
  groupMaterials,
  groupUnits,
} from "./plan-item-groups";
import { PlanItemSearch, PlanMaterialLabel, PlanProductHeading, TABLE_CLASS_NAME } from "./plan-item-parts";
import UpdateItemNotesModal, { type ItemNotesTarget } from "./update-item-notes-modal";

type ItemTimestamps = { completedAt: string | null; cancelledAt: string | null; carriedOverAt: string | null };

type ClosedActorItem = ItemTimestamps & {
  completedByUser: { id: string; name: string } | null;
  cancelledByUser: { id: string; name: string } | null;
  carriedOverByUser: { id: string; name: string } | null;
};

const ITEMS_TABLE_CLASS_NAME = `${TABLE_CLASS_NAME} min-w-200`;

type PlanItemStatusView = {
  label: string;
  semantic: SemanticStatus | null;
  Icon: LucideIcon;
};

function unitStatus(item: ClosedActorItem, translate: (en: string, ar: string) => string): PlanItemStatusView {
  if (item.completedAt) {
    const person = item.completedByUser?.name;
    return {
      label: person ? translate(`Completed by ${person}`, `مكتمل عن طريق ${person}`) : translate("Completed", "مكتمل"),
      semantic: "success",
      Icon: CheckCircle2,
    };
  }
  if (item.cancelledAt) {
    const person = item.cancelledByUser?.name;
    return {
      label: person ? translate(`Cancelled by ${person}`, `ملغى عن طريق ${person}`) : translate("Cancelled", "ملغى"),
      semantic: "danger",
      Icon: XCircle,
    };
  }
  if (item.carriedOverAt) {
    const person = item.carriedOverByUser?.name;
    return {
      label: person
        ? translate(`Carried over by ${person}`, `مرحّل عن طريق ${person}`)
        : translate("Carried over", "مرحّل"),
      semantic: "accent",
      Icon: Forward,
    };
  }
  return { label: translate("Open", "مفتوح"), semantic: "info", Icon: CircleDot };
}

function isOpen(item: ItemTimestamps) {
  return !item.completedAt && !item.cancelledAt && !item.carriedOverAt;
}

function isMaterialOpen(item: ProductionPlanBatchMaterialItem) {
  return item.remainingQuantity > 0;
}

function materialStatus(
  item: ProductionPlanBatchMaterialItem,
  translate: (en: string, ar: string) => string,
): PlanItemStatusView {
  return isMaterialOpen(item)
    ? { label: translate("Open", "مفتوح"), semantic: "info", Icon: CircleDot }
    : { label: translate("Closed", "مغلق"), semantic: null, Icon: Lock };
}

function PlanItemStatus({ status }: { status: PlanItemStatusView }) {
  const { Icon } = status;
  if (!status.semantic) {
    return (
      <span className="inline-flex max-w-full items-start gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
        <Icon size={13} className="mt-0.5 shrink-0" />
        <span className="leading-snug wrap-break-word">{status.label}</span>
      </span>
    );
  }

  const colors = getSemanticStatusColors(status.semantic);
  return (
    <span
      className={`inline-flex max-w-full items-start gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${colors.surfaceClass} ${colors.textClass}`}
    >
      <Icon size={13} className="mt-0.5 shrink-0" />
      <span className="leading-snug wrap-break-word">{status.label}</span>
    </span>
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
  const canUpdateItemNotes = useHasPermission(PERMISSIONS.UPDATE_PRODUCTION_PLAN_ITEM_NOTES);
  const canCompleteUnit = useHasPermission(PERMISSIONS.COMPLETE_PRODUCTION_PLAN_UNIT);
  const canCancelUnit = useHasPermission(PERMISSIONS.CANCEL_PRODUCTION_PLAN_UNIT);
  const canCompleteMaterial = useHasPermission(PERMISSIONS.COMPLETE_PRODUCTION_PLAN_MATERIAL_ITEM);
  const canCancelMaterial = useHasPermission(PERMISSIONS.CANCEL_PRODUCTION_PLAN_MATERIAL_ITEM);
  const canCarryOver = useHasPermission(PERMISSIONS.CARRY_OVER_PRODUCTION_PLAN_BATCH);
  const canCancel = useHasPermission(PERMISSIONS.CANCEL_PRODUCTION_PLAN_BATCH);
  const isLargeScreen = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });

  const batchQuery = useQuery({
    queryKey: queryKeys.productionPlans.detail(target?.batchId ?? ""),
    queryFn: ({ signal }) => productionPlansApi.getBatch({ privateRequest, id: target!.batchId, signal }),
    enabled: opened && !!target?.batchId,
    staleTime: staleTimes.productionPlans,
  });

  const [itemSearch, setItemSearch] = useState("");
  const [carryOpened, setCarryOpened] = useState(false);
  const [cancelOpened, setCancelOpened] = useState(false);
  const [itemActionTarget, setItemActionTarget] = useState<ItemActionTarget | null>(null);
  const [itemNotesTarget, setItemNotesTarget] = useState<ItemNotesTarget | null>(null);
  const [materialQuantityTarget, setMaterialQuantityTarget] = useState<MaterialQuantityTarget | null>(null);

  useEffect(() => {
    if (!opened) {
      setItemSearch("");
      setCarryOpened(false);
      setCancelOpened(false);
      setItemActionTarget(null);
      setItemNotesTarget(null);
      setMaterialQuantityTarget(null);
    }
  }, [opened]);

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

  function openUnitAction(action: ItemActionTarget["action"], item: ProductionPlanBatchUnitItem) {
    if (!isOpen(item)) return;
    setItemActionTarget({
      kind: "unit",
      action,
      itemIds: [item.id],
      labels: [item.serialNumber],
      productTitle: item.productTitle,
    });
  }

  function openMaterialQuantity(field: MaterialQuantityTarget["field"], item: ProductionPlanBatchMaterialItem) {
    if (!isMaterialOpen(item)) return;
    setMaterialQuantityTarget({ field, item });
  }

  const batch: ProductionPlanBatchDetailed | undefined = batchQuery.data;
  const hasOpenItems = !!batch && (batch.items.some(isOpen) || batch.materialItems.some(isMaterialOpen));
  const nestedOpened = carryOpened || cancelOpened || !!itemActionTarget || !!itemNotesTarget || !!materialQuantityTarget;
  const showBatchActions = !!batch && hasOpenItems && (canCarryOver || canCancel);
  const batchOpen = !!batch && !batch.cancelledAt;

  function notesCell(
    item: { id: string; notes: string | null },
    kind: ItemNotesTarget["kind"],
    label: string,
    open: boolean,
  ) {
    const canEdit = open && canUpdateItemNotes && batchOpen;
    const notesText = item.notes?.trim() ? item.notes : null;
    return (
      <Table.Td className={canEdit ? "p-0!" : undefined}>
        {canEdit ? (
          <button
            type="button"
            className="block h-full min-h-7 w-full cursor-pointer px-2 py-1 text-start wrap-break-word hover:bg-gray-50"
            aria-label={translate("Update item notes", "تحديث ملاحظات البند")}
            onClick={() => setItemNotesTarget({ kind, itemId: item.id, label, notes: item.notes })}
          >
            {notesText ?? <span className="text-gray-400">{translate("Add notes", "أضف ملاحظات")}</span>}
          </button>
        ) : (
          <span className="wrap-break-word">{item.notes}</span>
        )}
      </Table.Td>
    );
  }

  function materialQuantityCell(
    item: ProductionPlanBatchMaterialItem,
    field: MaterialQuantityTarget["field"],
  ) {
    const value = field === "cancelled" ? item.cancelledQuantity : item.completedQuantity;
    const canEdit =
      isMaterialOpen(item) && batchOpen && (field === "cancelled" ? canCancelMaterial : canCompleteMaterial);
    const formatted = formatQuantity(value);
    return (
      <Table.Td className={canEdit ? "p-0!" : undefined}>
        {canEdit ? (
          <button
            type="button"
            className="block h-full min-h-7 w-full cursor-pointer px-2 py-1 text-start tabular-nums hover:bg-gray-50"
            aria-label={
              field === "cancelled"
                ? translate("Set cancelled quantity", "تعيين الكمية الملغاة")
                : translate("Set completed quantity", "تعيين الكمية المكتملة")
            }
            onClick={() => openMaterialQuantity(field, item)}
          >
            {formatted}
          </button>
        ) : (
          formatted
        )}
      </Table.Td>
    );
  }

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
            {batchQuery.error ? (
              <div className="shrink-0">
                <ErrorAlert error={getErrorMessage(locale, batchQuery.error)} />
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
                                      <Badge
                                        size="xs"
                                        variant="light"
                                        color="gray"
                                        leftSection={<Lock size={11} />}
                                        className="normal-case"
                                      >
                                        {translate("Closed", "مغلق")}
                                      </Badge>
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
                                          <Table.Th className="w-[22%]">{translate("Status", "الحالة")}</Table.Th>
                                          <Table.Th>{translate("Notes", "ملاحظات")}</Table.Th>
                                          <Table.Th className="w-[22%]">{translate("Action", "الإجراء")}</Table.Th>
                                        </Table.Tr>
                                      </Table.Thead>
                                      <Table.Tbody>
                                        {product.units.map((item) => {
                                          const showUnitActions =
                                            isOpen(item) && batchOpen && (canCompleteUnit || canCancelUnit);
                                          return (
                                            <Table.Tr
                                              key={item.id}
                                              className={isOpen(item) ? "text-gray-700" : "bg-gray-50/60 text-gray-500"}
                                            >
                                              <Table.Td className="font-mono">{item.serialNumber}</Table.Td>
                                              <Table.Td>
                                                <PlanItemStatus status={unitStatus(item, translate)} />
                                              </Table.Td>
                                              {notesCell(item, "unit", item.serialNumber, isOpen(item))}
                                              <Table.Td>
                                                {showUnitActions ? (
                                                  <div className="flex flex-wrap gap-1">
                                                    {canCompleteUnit ? (
                                                      <Button
                                                        size="compact-xs"
                                                        color="teal"
                                                        variant="light"
                                                        onClick={() => openUnitAction("complete", item)}
                                                      >
                                                        {translate("Complete", "إكمال")}
                                                      </Button>
                                                    ) : null}
                                                    {canCancelUnit ? (
                                                      <Button
                                                        size="compact-xs"
                                                        color="clay"
                                                        variant="light"
                                                        onClick={() => openUnitAction("cancel", item)}
                                                      >
                                                        {translate("Cancel", "إلغاء")}
                                                      </Button>
                                                    ) : null}
                                                  </div>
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
                      <Divider
                        variant="dashed"
                        labelPosition="center"
                        label={
                          <span className="text-xs text-gray-500">
                            {translate("Manufactured materials", "المواد المصنعة")}
                          </span>
                        }
                      />
                      {visibleMaterialGroups.map((category) => {
                        const categoryOpenCount = category.lines.filter(isMaterialOpen).length;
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
                                    <Table.Th className="w-[22%]">{translate("Material", "المادة")}</Table.Th>
                                    <Table.Th className="w-[10%]">{translate("Planned", "المخطط")}</Table.Th>
                                    <Table.Th className="w-[10%]">{translate("Completed", "المكتمل")}</Table.Th>
                                    <Table.Th className="w-[10%]">{translate("Cancelled", "الملغى")}</Table.Th>
                                    <Table.Th className="w-[10%]">{translate("Carried over", "المرحّل")}</Table.Th>
                                    <Table.Th className="w-[10%]">{translate("Remaining", "المتبقي")}</Table.Th>
                                    <Table.Th className="w-[12%]">{translate("Status", "الحالة")}</Table.Th>
                                    <Table.Th>{translate("Notes", "ملاحظات")}</Table.Th>
                                  </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                  {category.lines.map((item) => (
                                    <Table.Tr
                                      key={item.id}
                                      className={isMaterialOpen(item) ? "text-gray-700" : "bg-gray-50/60 text-gray-500"}
                                    >
                                      <Table.Td>
                                        <PlanMaterialLabel line={item} />
                                      </Table.Td>
                                      <Table.Td>
                                        {formatQuantity(item.quantity)}{" "}
                                        {getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}
                                      </Table.Td>
                                      {materialQuantityCell(item, "completed")}
                                      {materialQuantityCell(item, "cancelled")}
                                      <Table.Td>{formatQuantity(item.carriedOverQuantity)}</Table.Td>
                                      <Table.Td>{formatQuantity(item.remainingQuantity)}</Table.Td>
                                      <Table.Td>
                                        <PlanItemStatus status={materialStatus(item, translate)} />
                                      </Table.Td>
                                      {notesCell(item, "material", item.materialTitle, isMaterialOpen(item))}
                                    </Table.Tr>
                                  ))}
                                </Table.Tbody>
                              </Table>
                            </div>
                          </div>
                        );
                      })}
                    </section>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col gap-1">
                  <span className="block text-start text-xs text-gray-500">
                    {translate(
                      `This batch was created on ${formatDateAndTime(batch.createdAt, locale)} by ${batch.createdByUser?.name ?? "-"}.`,
                      `تم إنشاء هذه الدفعة في ${formatDateAndTime(batch.createdAt, locale)} عن طريق ${batch.createdByUser?.name ?? "-"}.`,
                    )}
                  </span>
                  {batch.carriedOverFromBatch ? (
                    <span className="block text-start text-xs text-gray-500">
                      {translate("Carried over from another batch.", "تم الترحيل من دفعة أخرى.")}
                    </span>
                  ) : null}
                </div>

                <div className="flex shrink-0 justify-end gap-2">
                  <Button size="xs" variant="default" onClick={onClose}>
                    {translate("Close", "إغلاق")}
                  </Button>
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
      <ConfirmItemActionModal
        opened={!!itemActionTarget}
        batch={batch ?? null}
        target={itemActionTarget}
        onClose={() => setItemActionTarget(null)}
        onCompleted={() => setItemActionTarget(null)}
      />
      <UpdateItemNotesModal
        opened={!!itemNotesTarget}
        batch={batch ?? null}
        target={itemNotesTarget}
        onClose={() => setItemNotesTarget(null)}
        onCompleted={() => setItemNotesTarget(null)}
      />
      <SetMaterialQuantityModal
        opened={!!materialQuantityTarget}
        batch={batch ?? null}
        target={materialQuantityTarget}
        onClose={() => setMaterialQuantityTarget(null)}
        onCompleted={() => setMaterialQuantityTarget(null)}
      />
    </>
  );
}
