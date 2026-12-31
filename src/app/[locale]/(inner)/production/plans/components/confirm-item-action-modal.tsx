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

export type ItemActionTarget = {
  kind: "unit";
  action: "complete" | "cancel";
  itemIds: string[];
  labels: string[];
  productTitle: string;
};

export default function ConfirmItemActionModal({
  opened,
  batch,
  target,
  onClose,
  onCompleted,
}: {
  opened: boolean;
  batch: ProductionPlanBatchDetailed | null;
  target: ItemActionTarget | null;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const isCancel = target?.action === "cancel";
  const label = target?.labels[0] ?? "";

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
  const message = isCancel
    ? translate(`This will cancel unit ${label}.`, `سيتم إلغاء الوحدة ${label}.`)
    : translate(`This will mark unit ${label} as completed.`, `سيتم تعليم الوحدة ${label} كمكتملة.`);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={<PlanModalHeading title={title} reviewNumber={batch?.reviewNumber} customerName={batch?.customerName} />}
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
        {target?.productTitle ? <p className="text-xs font-medium text-gray-800">{target.productTitle}</p> : null}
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
