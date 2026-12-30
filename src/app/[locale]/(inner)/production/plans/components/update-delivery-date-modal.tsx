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
import { dateOnlyToTwoPmIso, toDatePickerValue } from "@/lib/helpers/datetime-picker";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoardRow } from "@/types/production-plan";

export default function UpdateDeliveryDateModal({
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
  const [deliveryDate, setDeliveryDate] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!opened || !batch) return;
    setDeliveryDate(batch.plannedDeliveryDate ? toDatePickerValue(batch.plannedDeliveryDate) : null);
    setError("");
  }, [batch, opened]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!batch) return;
      return await productionPlansApi.updateDeliveryDate({
        privateRequest,
        id: batch.id,
        dto: { plannedDeliveryDate: dateOnlyToTwoPmIso(deliveryDate) },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
      onClose();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  const title = batch
    ? `${translate("Update delivery date", "تحديث تاريخ التسليم")} · ${batch.reviewNumber}`
    : translate("Update delivery date", "تحديث تاريخ التسليم");

  return (
    <Modal opened={opened} onClose={onClose} title={title} size="sm">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        {error ? <ErrorAlert error={error} /> : null}
        <DatePickerInput
          label={translate("Delivery date", "تاريخ التسليم")}
          placeholder={translate("Select date", "اختر التاريخ")}
          value={deliveryDate}
          onChange={setDeliveryDate}
          clearable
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
