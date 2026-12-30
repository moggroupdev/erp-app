"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, NumberInput, Table } from "@mantine/core";
import DatePickerInput from "@/components/ui/date-picker-input";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { dateOnlyToTwoPmIso } from "@/lib/helpers/datetime-picker";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBatchDetailed } from "@/types/production-plan";
import PlanModalHeading from "./plan-modal-heading";
import { PlanMaterialLabel, TABLE_CLASS_NAME } from "./plan-item-parts";

function isOpen(item: { completedAt: string | null; cancelledAt: string | null; carriedOverAt: string | null }) {
  return !item.completedAt && !item.cancelledAt && !item.carriedOverAt;
}

export default function CarryOverBatchModal({
  opened,
  batch,
  onClose,
  onCompleted,
}: {
  opened: boolean;
  batch: ProductionPlanBatchDetailed | null;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [carryDate, setCarryDate] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, number | "">>({});
  const [error, setError] = useState("");

  const openMaterials = batch?.materialItems.filter(isOpen) ?? [];
  const openUnits = batch?.items.filter(isOpen) ?? [];

  useEffect(() => {
    if (!opened || !batch) return;
    setCarryDate(null);
    setProgress(
      Object.fromEntries(batch.materialItems.filter(isOpen).map((item) => [item.id, item.completedQuantity ?? ""])),
    );
    setError("");
  }, [batch, opened]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch) return;
      const materialProgress = openMaterials.map((item) => {
        const completedQuantity = progress[item.id];
        if (completedQuantity === "" || completedQuantity == null) {
          throw new Error(
            translate("Enter completed quantity for each open material line.", "أدخل الكمية المكتملة لكل بند مادة مفتوح."),
          );
        }
        return { id: item.id, completedQuantity: Number(completedQuantity) };
      });
      return await productionPlansApi.carryOver({
        privateRequest,
        id: batch.id,
        dto: {
          plannedDeliveryDate: dateOnlyToTwoPmIso(carryDate),
          notes: null,
          materialProgress,
        },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
      onCompleted();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <PlanModalHeading
          title={translate("Carry over open items", "ترحيل البنود المفتوحة")}
          reviewNumber={batch?.reviewNumber}
          customerName={batch?.customerName}
        />
      }
      size="lg"
    >
      <form
        className="flex flex-col gap-3 text-xs"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        {error ? <ErrorAlert error={error} /> : null}
        <p className="text-gray-700">
          {translate(
            "Open units and remaining material quantities move to a new batch. Enter the completed quantity on each open material line first.",
            "تنتقل الوحدات المفتوحة والكميات المتبقية من المواد إلى دفعة جديدة. أدخل الكمية المكتملة لكل بند مادة مفتوح أولاً.",
          )}
        </p>
        <p className="text-gray-500">
          {translate(
            `Open units: ${openUnits.length}. Open material lines: ${openMaterials.length}.`,
            `الوحدات المفتوحة: ${openUnits.length}. بنود المواد المفتوحة: ${openMaterials.length}.`,
          )}
        </p>
        <DatePickerInput
          label={translate("Carry-over delivery date", "تاريخ تسليم الترحيل")}
          placeholder={translate("Select date", "اختر التاريخ")}
          value={carryDate}
          onChange={setCarryDate}
          size="xs"
        />
        {openMaterials.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-gray-100">
            <Table className={`${TABLE_CLASS_NAME} min-w-120`} horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th className="w-[46%]">{translate("Material", "المادة")}</Table.Th>
                  <Table.Th className="w-[24%]">{translate("Planned", "المخطط")}</Table.Th>
                  <Table.Th>{translate("Completed qty", "الكمية المكتملة")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {openMaterials.map((item) => (
                  <Table.Tr key={item.id} className="text-gray-700">
                    <Table.Td>
                      <PlanMaterialLabel line={item} />
                    </Table.Td>
                    <Table.Td>
                      {formatQuantity(item.quantity)} {getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}
                    </Table.Td>
                    <Table.Td>
                      <NumberInput
                        variant="unstyled"
                        radius={0}
                        hideControls
                        min={0}
                        max={item.quantity}
                        placeholder={translate("Enter quantity", "أدخل الكمية")}
                        aria-label={translate(
                          `Completed quantity for ${item.materialTitle}`,
                          `الكمية المكتملة من ${item.materialTitle}`,
                        )}
                        value={progress[item.id] ?? ""}
                        onChange={(value) =>
                          setProgress((current) => ({
                            ...current,
                            [item.id]: value === "" ? "" : Number(value),
                          }))
                        }
                        size="xs"
                      />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" type="button" onClick={onClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <Button size="xs" color="haze" type="submit" loading={mutation.isPending} disabled={!batch}>
            {translate("Carry over open items", "ترحيل البنود المفتوحة")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
