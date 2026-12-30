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
import { formatDate } from "@/lib/helpers/date-formaters";
import { dateOnlyToTwoPmIso, toDatePickerValue } from "@/lib/helpers/datetime-picker";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductionPlanBoardRow } from "@/types/production-plan";
import PlanModalHeading from "./plan-modal-heading";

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
  const [confirmClear, setConfirmClear] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!opened || !batch) return;
    setDeliveryDate(batch.plannedDeliveryDate ? toDatePickerValue(batch.plannedDeliveryDate) : null);
    setConfirmClear(false);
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

  const originalDate = batch?.plannedDeliveryDate ? toDatePickerValue(batch.plannedDeliveryDate) : null;
  const removingDate = !!originalDate && !deliveryDate;

  function submit() {
    if (removingDate && !confirmClear) {
      setConfirmClear(true);
      setError("");
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <PlanModalHeading
          title={
            confirmClear
              ? translate("Confirm date removal", "تأكيد إزالة التاريخ")
              : translate("Update delivery date", "تحديث تاريخ التسليم")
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
          submit();
        }}
      >
        {error ? <ErrorAlert error={error} /> : null}
        {confirmClear ? (
          <p className="text-xs text-gray-700">
            {translate(
              `This will remove the delivery date ${originalDate ? formatDate(originalDate, locale) : ""}. The batch will move to the undated group.`,
              `سيتم إزالة تاريخ التسليم ${originalDate ? formatDate(originalDate, locale) : ""}. ستنتقل الدفعة إلى مجموعة بدون موعد.`,
            )}
          </p>
        ) : (
          <DatePickerInput
            label={translate("Delivery date", "تاريخ التسليم")}
            placeholder={translate("Select date", "اختر التاريخ")}
            value={deliveryDate}
            onChange={setDeliveryDate}
            clearable
            size="xs"
          />
        )}
        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" type="button" onClick={confirmClear ? () => setConfirmClear(false) : onClose}>
            {confirmClear ? translate("Back", "رجوع") : translate("Close", "إغلاق")}
          </Button>
          <Button
            size="xs"
            color={confirmClear ? "clay" : "haze"}
            type="submit"
            loading={mutation.isPending}
            disabled={!batch}
          >
            {confirmClear ? translate("Remove date", "إزالة التاريخ") : translate("Save changes", "حفظ التغييرات")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
