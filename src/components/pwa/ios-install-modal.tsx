"use client";

import { Button } from "@mantine/core";
import { Share } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import Modal from "@/components/ui/modal";

export default function IosInstallModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { translate } = useI18n();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={translate("Install MOG ERP", "تثبيت MOG ERP")}
      centerTitle
      size="sm"
    >
      <ol className="mb-5 flex list-decimal flex-col gap-3 ps-5 text-sm text-gray-700">
        <li>
          {translate("Tap the Share button", "اضغط زر المشاركة")}{" "}
          <Share size={14} className="mx-0.5 inline align-text-bottom text-haze-600" aria-hidden />{" "}
          {translate("in Safari.", "في Safari.")}
        </li>
        <li>{translate('Choose "Add to Home Screen".', 'اختر "إضافة إلى الشاشة الرئيسية".')}</li>
        <li>{translate("Confirm Add to finish installing.", "أكد الإضافة لإكمال التثبيت.")}</li>
      </ol>

      <Button type="button" color="haze" fullWidth radius="md" onClick={onClose}>
        {translate("Got it", "حسناً")}
      </Button>
    </Modal>
  );
}
