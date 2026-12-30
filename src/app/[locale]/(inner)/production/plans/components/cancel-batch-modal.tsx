"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Textarea } from "@mantine/core";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBatchDetailed } from "@/types/production-plan";
import PlanModalHeading from "./plan-modal-heading";

export default function CancelBatchModal({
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
  const [cancelReason, setCancelReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!opened) return;
    setCancelReason("");
    setError("");
  }, [opened]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch) return;
      return await productionPlansApi.cancelBatch({
        privateRequest,
        id: batch.id,
        dto: { cancellationReason: cancelReason.trim() },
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
          title={translate("Cancel batch", "إلغاء الدفعة")}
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
        <p className="text-xs text-gray-700">
          {translate(
            "Open units and material lines on this batch will be cancelled. Completed and carried-over items stay as they are.",
            "سيتم إلغاء الوحدات وبنود المواد المفتوحة في هذه الدفعة. تبقى البنود المكتملة والمرحّلة كما هي.",
          )}
        </p>
        <Textarea
          label={translate("Cancellation reason", "سبب الإلغاء")}
          placeholder={translate("Enter reason", "أدخل السبب")}
          value={cancelReason}
          onChange={(event) => setCancelReason(event.currentTarget.value)}
          size="xs"
          minRows={3}
          autosize
        />
        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" type="button" onClick={onClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <Button
            size="xs"
            color="clay"
            type="submit"
            loading={mutation.isPending}
            disabled={!batch || !cancelReason.trim()}
          >
            {translate("Cancel batch", "إلغاء الدفعة")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
