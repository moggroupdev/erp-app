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

export type ItemNotesTarget = {
  kind: "unit" | "material";
  itemId: string;
  label: string;
  notes: string | null;
};

export default function UpdateItemNotesModal({
  opened,
  batch,
  target,
  onClose,
  onCompleted,
}: {
  opened: boolean;
  batch: ProductionPlanBatchDetailed | null;
  target: ItemNotesTarget | null;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!opened || !target) return;
    setNotes(target.notes ?? "");
    setError("");
  }, [opened, target]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch || !target) return;
      const dto = { notes: notes.trim() || null };
      if (target.kind === "material") {
        return await productionPlansApi.updateMaterialItemNotes({
          privateRequest,
          id: batch.id,
          itemId: target.itemId,
          dto,
        });
      }
      return await productionPlansApi.updateUnitItemNotes({
        privateRequest,
        id: batch.id,
        itemId: target.itemId,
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
          title={translate("Update item notes", "تحديث ملاحظات البند")}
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
        {target ? <p className="text-xs text-gray-700">{target.label}</p> : null}
        <Textarea
          label={translate("Notes", "ملاحظات")}
          placeholder={translate("Enter notes", "أدخل الملاحظات")}
          value={notes}
          onChange={(event) => setNotes(event.currentTarget.value)}
          size="xs"
          minRows={3}
          autosize
        />
        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" type="button" onClick={onClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <Button size="xs" color="haze" type="submit" loading={mutation.isPending} disabled={!batch || !target}>
            {translate("Save notes", "حفظ الملاحظات")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
