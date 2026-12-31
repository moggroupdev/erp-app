"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, NumberInput } from "@mantine/core";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBatchDetailed, ProductionPlanBatchMaterialItem } from "@/types/production-plan";
import PlanModalHeading from "./plan-modal-heading";

export type MaterialQuantityTarget = {
  field: "completed" | "cancelled";
  item: ProductionPlanBatchMaterialItem;
};

export default function SetMaterialQuantityModal({
  opened,
  batch,
  target,
  onClose,
  onCompleted,
}: {
  opened: boolean;
  batch: ProductionPlanBatchDetailed | null;
  target: MaterialQuantityTarget | null;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState<number | "">("");
  const [error, setError] = useState("");
  const isCancelled = target?.field === "cancelled";
  const current = target ? (isCancelled ? target.item.cancelledQuantity : target.item.completedQuantity) : 0;
  const max = target
    ? target.item.quantity -
      (isCancelled ? target.item.completedQuantity : target.item.cancelledQuantity) -
      target.item.carriedOverQuantity
    : 0;

  useEffect(() => {
    if (!opened || !target) return;
    setQuantity(isCancelled ? target.item.cancelledQuantity : target.item.completedQuantity);
    setError("");
  }, [isCancelled, opened, target]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch || !target) return;
      if (quantity === "" || quantity == null) {
        throw new Error(translate("Enter quantity", "أدخل الكمية"));
      }
      const dto = { quantity: Number(quantity) };
      if (target.field === "cancelled") {
        return await productionPlansApi.setMaterialCancelledQuantity({
          privateRequest,
          id: batch.id,
          itemId: target.item.id,
          dto,
        });
      }
      return await productionPlansApi.setMaterialCompletedQuantity({
        privateRequest,
        id: batch.id,
        itemId: target.item.id,
        dto,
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
          title={
            isCancelled
              ? translate("Set cancelled quantity", "تعيين الكمية الملغاة")
              : translate("Set completed quantity", "تعيين الكمية المكتملة")
          }
          reviewNumber={batch?.reviewNumber}
          customerName={batch?.customerName}
        />
      }
      size="lg"
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        {error ? <ErrorAlert error={error} /> : null}
        {target ? (
          <p className="text-xs text-gray-700">
            {target.item.materialTitle}{" "}
            <span className="text-gray-500">({getMaterialUnitLabel(target.item.unitOfMeasurementSelected, locale)})</span>
          </p>
        ) : null}
        <NumberInput
          label={
            isCancelled
              ? translate("Cancelled quantity", "الكمية الملغاة")
              : translate("Completed quantity", "الكمية المكتملة")
          }
          placeholder={translate("Enter quantity", "أدخل الكمية")}
          min={0}
          max={max}
          hideControls
          value={quantity}
          onChange={(value) => setQuantity(value === "" ? "" : Number(value))}
          size="xs"
        />
        <p className="text-xs text-gray-500">
          {translate(`Current value: ${current}. Maximum: ${max}.`, `القيمة الحالية: ${current}. الحد الأقصى: ${max}.`)}
        </p>
        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" type="button" onClick={onClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <Button
            size="xs"
            color={isCancelled ? "clay" : "teal"}
            type="submit"
            loading={mutation.isPending}
            disabled={!batch || !target}
          >
            {translate("Save quantity", "حفظ الكمية")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
