"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, TextInput } from "@mantine/core";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoardRow } from "@/types/production-plan";
import PlanModalHeading from "./plan-modal-heading";

export default function UpdateCurrentActionModal({
  opened,
  batch,
  onClose,
}: {
  opened: boolean;
  batch: ProductionPlanBoardRow | null;
  onClose: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [currentAction, setCurrentAction] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!opened || !batch) return;
    setCurrentAction(batch.currentAction ?? "");
    setError("");
  }, [batch, opened]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch) return;
      return await productionPlansApi.updateCurrentAction({
        privateRequest,
        id: batch.id,
        dto: { currentAction: currentAction.trim() || null },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
      onClose();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <PlanModalHeading
          title={translate("Update current action", "تحديث الموقف الحالي")}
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
        <TextInput
          label={translate("Current action", "الموقف الحالي")}
          placeholder={translate("Enter current action", "أدخل الموقف الحالي")}
          value={currentAction}
          onChange={(event) => setCurrentAction(event.currentTarget.value)}
          size="xs"
        />
        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" type="button" onClick={onClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <Button size="xs" color="haze" type="submit" loading={mutation.isPending} disabled={!batch}>
            {translate("Save changes", "حفظ التغييرات")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
