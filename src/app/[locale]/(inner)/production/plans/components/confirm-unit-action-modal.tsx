"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@mantine/core";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBatchDetailed } from "@/types/production-plan";
import PlanModalHeading from "./plan-modal-heading";

export type UnitActionTarget = {
  action: "complete" | "cancel";
  itemIds: string[];
  labels: string[];
};

export default function ConfirmUnitActionModal({
  opened,
  batch,
  target,
  onClose,
  onCompleted,
}: {
  opened: boolean;
  batch: ProductionPlanBatchDetailed | null;
  target: UnitActionTarget | null;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const isCancel = target?.action === "cancel";
  const count = target?.itemIds.length ?? 0;

  useEffect(() => {
    if (!opened) return;
    setError("");
  }, [opened]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch || !target || target.itemIds.length === 0) return;
      const request = target.action === "complete" ? productionPlansApi.completeUnits : productionPlansApi.cancelUnits;
      return await request({ privateRequest, id: batch.id, dto: { itemIds: target.itemIds } });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
      onCompleted();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  const title = isCancel
    ? translate("Cancel product unit", "إلغاء وحدة المنتج")
    : translate("Complete product unit", "إكمال وحدة المنتج");
  const message =
    count === 1
      ? isCancel
        ? translate(`This will cancel unit ${target?.labels[0] ?? ""}.`, `سيتم إلغاء الوحدة ${target?.labels[0] ?? ""}.`)
        : translate(
            `This will mark unit ${target?.labels[0] ?? ""} as completed.`,
            `سيتم تعليم الوحدة ${target?.labels[0] ?? ""} كمكتملة.`,
          )
      : isCancel
        ? translate(`This will cancel ${count} open units.`, `سيتم إلغاء ${count} وحدات مفتوحة.`)
        : translate(`This will mark ${count} open units as completed.`, `سيتم تعليم ${count} وحدات مفتوحة كمكتملة.`);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <PlanModalHeading
          title={
            count === 1
              ? title
              : isCancel
                ? translate("Cancel product units", "إلغاء وحدات المنتج")
                : translate("Complete product units", "إكمال وحدات المنتج")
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
        <p className="text-xs text-gray-700">{message}</p>
        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" type="button" onClick={onClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <Button
            size="xs"
            color={isCancel ? "clay" : "teal"}
            type="submit"
            loading={mutation.isPending}
            disabled={!batch || !target || target.itemIds.length === 0}
          >
            {isCancel ? translate("Cancel", "إلغاء") : translate("Complete", "إكمال")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
