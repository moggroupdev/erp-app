"use client";

import { Alert, Button } from "@mantine/core";
import { AlertTriangle } from "lucide-react";
import Modal from "@/components/ui/modal";
import { useI18n } from "@/lib/i18n/hooks";
import { getReadyBomDemotionWarning } from "@/lib/constants/enums/product-bom-status";

export default function ReadyBomDemotionConfirmModal({
  opened,
  onClose,
  onConfirm,
  isPending = false,
  title,
  message,
  confirmLabel,
}: {
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending?: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
}) {
  const { translate, translation } = useI18n();

  return (
    <Modal
      opened={opened}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={title ?? translate("Confirm save", "تأكيد الحفظ")}
    >
      <div className="flex flex-col gap-4">
        {message && <p className="text-sm leading-[1.75] text-gray-700">{message}</p>}

        <Alert color="ochre" variant="light" radius="md" icon={<AlertTriangle size={16} />}>
          <p className="text-sm leading-[1.75]">{getReadyBomDemotionWarning(translate)}</p>
        </Alert>

        <div className="flex gap-2">
          <Button variant="light" color="dark" radius="md" onClick={onClose} disabled={isPending} fullWidth>
            {translation.cancel}
          </Button>
          <Button color="ochre" radius="md" loading={isPending} onClick={onConfirm} fullWidth>
            {confirmLabel ?? translate("Save anyway", "حفظ على أي حال")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
