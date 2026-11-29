"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge, Button } from "@mantine/core";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";
import SelectProductBomStatus from "@/components/global/selections/enum-based/select-product-bom-status";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import bomsApi from "@/lib/api/boms";
import { queryKeys } from "@/lib/api/query-keys";
import getErrorMessage from "@/lib/helpers/get-error-message";
import {
  getProductBomStatusBadgeColor,
  getProductBomStatusLabel,
  isValidProductBomStatus,
  type ProductBomStatus,
} from "@/lib/constants/enums/product-bom-status";

export default function SetBomStatusModal({
  opened,
  onClose,
  dimensionId,
  currentStatus,
}: {
  opened: boolean;
  onClose: () => void;
  dimensionId: string;
  currentStatus: ProductBomStatus;
}) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string | null>(currentStatus);

  useEffect(() => {
    if (opened) setSelectedStatus(currentStatus);
  }, [opened, currentStatus]);

  const mutation = useMutation({
    mutationFn: (bomStatus: ProductBomStatus) =>
      bomsApi.setStatus({ privateRequest, dimensionId, dto: { bomStatus } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.boms.detail(dimensionId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success(translate("BOM status updated successfully.", "تم تحديث حالة قائمة المواد بنجاح."));
      handleClose();
    },
  });

  const error = mutation.error ? getErrorMessage(locale, mutation.error) : "";
  const canSubmit =
    !!selectedStatus &&
    isValidProductBomStatus(selectedStatus) &&
    selectedStatus !== currentStatus &&
    !mutation.isPending;

  function handleClose() {
    onClose();
    setTimeout(() => {
      mutation.reset();
      setSelectedStatus(currentStatus);
    }, 250);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStatus || !isValidProductBomStatus(selectedStatus) || selectedStatus === currentStatus) return;
    mutation.mutate(selectedStatus);
  }

  return (
    <Modal
      opened={opened}
      onClose={() => {
        if (!mutation.isPending) handleClose();
      }}
      title={translate("Change BOM Status", "تغيير حالة قائمة المواد")}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
          <span className="text-sm text-gray-600">{translate("Current status", "الحالة الحالية")}</span>
          <Badge size="sm" variant="light" color={getProductBomStatusBadgeColor(currentStatus)} radius="md">
            {getProductBomStatusLabel(currentStatus, locale)}
          </Badge>
        </div>

        <SelectProductBomStatus
          value={selectedStatus}
          setValue={setSelectedStatus}
          label={translate("New status", "الحالة الجديدة")}
          placeholder={translate("Select status", "اختر الحالة")}
          clearable={false}
          required
        />

        <div className="flex gap-2">
          <Button type="button" variant="light" color="dark" radius="md" onClick={handleClose} disabled={mutation.isPending} fullWidth>
            {translation.cancel}
          </Button>
          <Button type="submit" color="haze" radius="md" loading={mutation.isPending} disabled={!canSubmit} fullWidth>
            {translate("Update Status", "تحديث الحالة")}
          </Button>
        </div>

        {error && <ErrorAlert error={error} />}
      </form>
    </Modal>
  );
}
