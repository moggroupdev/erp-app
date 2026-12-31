"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@mantine/core";
import DatePickerInput from "@/components/ui/date-picker-input";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { dateOnlyToTwoPmIso } from "@/lib/helpers/datetime-picker";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBatchDetailed } from "@/types/production-plan";
import PlanModalHeading from "./plan-modal-heading";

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
  const [error, setError] = useState("");

  const openMaterials = batch?.materialItems.filter((item) => item.remainingQuantity > 0) ?? [];
  const openUnits = batch?.items.filter(isOpen) ?? [];

  useEffect(() => {
    if (!opened || !batch) return;
    setCarryDate(null);
    setError("");
  }, [batch, opened]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch) return;
      return await productionPlansApi.carryOver({
        privateRequest,
        id: batch.id,
        dto: {
          plannedDeliveryDate: dateOnlyToTwoPmIso(carryDate),
          notes: null,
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
            "Open units and remaining material quantities move to a new batch.",
            "تنتقل الوحدات المفتوحة والكميات المتبقية من المواد إلى دفعة جديدة.",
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
