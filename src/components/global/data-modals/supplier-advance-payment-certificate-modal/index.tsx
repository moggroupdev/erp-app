"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ActionIcon, Button, FileButton, Textarea, TextInput } from "@mantine/core";
import { FileImage, FileText, RefreshCw, Trash2, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import suppliersApi from "@/lib/api/suppliers";
import getErrorMessage from "@/lib/helpers/get-error-message";
import {
  formatCertificateAttachmentLabel,
  repairUtf8MojibakeFilename,
} from "@/lib/helpers/certificate-filename";
import { queryKeys } from "@/lib/api/query-keys";
import type { SupplierAdvancePaymentCertificate } from "@/types/supplier";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";
import DatePickerInput from "@/components/ui/date-picker-input";

const ACCEPT = "application/pdf,.pdf,image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp";

function getAttachmentExt(name: string | null | undefined): string {
  if (!name) return "";
  const dot = name.lastIndexOf(".");
  if (dot < 0) return "";
  return name.slice(dot + 1).toUpperCase();
}

function isImageAttachment(name: string | null | undefined): boolean {
  const ext = getAttachmentExt(name).toLowerCase();
  return ext === "jpg" || ext === "jpeg" || ext === "png" || ext === "webp";
}

type Props = {
  opened: boolean;
  close: () => void;
  supplierId: string;
  certificateToUpdate?: SupplierAdvancePaymentCertificate | null;
};

export default function SupplierAdvancePaymentCertificateModal({
  opened,
  close,
  supplierId,
  certificateToUpdate = null,
}: Props) {
  const { locale, translate, translation } = useI18n();
  const queryClient = useQueryClient();
  const privateRequest = usePrivateRequest();
  const resetFileRef = useRef<() => void>(null);

  const [validationError, setValidationError] = useState("");
  const [validFrom, setValidFrom] = useState<string | null>(null);
  const [validTo, setValidTo] = useState<string | null>(null);
  const [requestNumber, setRequestNumber] = useState("");
  const [officeReferenceNumber, setOfficeReferenceNumber] = useState("");
  const [issuedNumber, setIssuedNumber] = useState("");
  const [noticeDate, setNoticeDate] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);

  const isUpdate = !!certificateToUpdate;

  useEffect(() => {
    if (!opened) return;
    if (certificateToUpdate) {
      setValidFrom(certificateToUpdate.validFrom.slice(0, 10));
      setValidTo(certificateToUpdate.validTo.slice(0, 10));
      setRequestNumber(certificateToUpdate.requestNumber || "");
      setOfficeReferenceNumber(certificateToUpdate.officeReferenceNumber || "");
      setIssuedNumber(certificateToUpdate.issuedNumber || "");
      setNoticeDate(certificateToUpdate.noticeDate ? certificateToUpdate.noticeDate.slice(0, 10) : null);
      setNotes(certificateToUpdate.notes || "");
      setFile(null);
      setRemoveExistingFile(false);
    } else {
      reset();
    }
    setValidationError("");
    // eslint-disable-next-line react-hooks/set-state-in-effect
  }, [opened, certificateToUpdate]);

  function reset() {
    setValidFrom(null);
    setValidTo(null);
    setRequestNumber("");
    setOfficeReferenceNumber("");
    setIssuedNumber("");
    setNoticeDate(null);
    setNotes("");
    setFile(null);
    setRemoveExistingFile(false);
    resetFileRef.current?.();
  }

  const mutation = useMutation({
    mutationFn: async () => {
      const dto = {
        validFrom: validFrom!,
        validTo: validTo!,
        requestNumber: requestNumber.trim() || null,
        officeReferenceNumber: officeReferenceNumber.trim() || null,
        issuedNumber: issuedNumber.trim() || null,
        noticeDate: noticeDate || null,
        notes: notes.trim() || null,
      };

      if (isUpdate && certificateToUpdate) {
        return await suppliersApi.updateAdvancePaymentCertificate({
          privateRequest,
          id: supplierId,
          certificateId: certificateToUpdate.id,
          dto,
          file,
          removeFile: removeExistingFile && !file,
        });
      }

      return await suppliersApi.addAdvancePaymentCertificate({
        privateRequest,
        id: supplierId,
        dto,
        file,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.suppliers.advancePaymentCertificates(supplierId),
      });
      handleClose();
    },
  });

  const error = validationError || (mutation.error ? getErrorMessage(locale, mutation.error) : "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError("");

    if (!validFrom || !validTo)
      return setValidationError(
        translate("Please select the validity start and end dates.", "يرجى اختيار تاريخي بداية ونهاية السريان."),
      );
    if (validFrom > validTo)
      return setValidationError(
        translate(
          "The validity start date must be on or before the end date.",
          "يجب أن يكون تاريخ بداية السريان في أو قبل تاريخ النهاية.",
        ),
      );

    mutation.mutate();
  }

  function handleClose() {
    close();
    setTimeout(() => {
      reset();
      setValidationError("");
      mutation.reset();
    }, 250);
  }

  function handleFileChange(next: File | null) {
    setFile(next);
    if (next) setRemoveExistingFile(false);
  }

  function handleRemoveExistingFile() {
    setFile(null);
    resetFileRef.current?.();
    setRemoveExistingFile(true);
  }

  const title = isUpdate
    ? translate("Edit Advance Payment Certificate", "تعديل شهادة الدفعات المقدمة")
    : translate("Add Advance Payment Certificate", "إضافة شهادة دفعات مقدمة");

  const hadExistingFile = !!certificateToUpdate?.filename && !removeExistingFile;
  const existingFullName = certificateToUpdate?.originalFilename
    ? repairUtf8MojibakeFilename(certificateToUpdate.originalFilename)
    : null;
  const displayName = file?.name
    ? file.name
    : existingFullName
      ? formatCertificateAttachmentLabel(existingFullName, translate("Attachment", "مرفق"), 52)
      : null;
  const fullNameTitle = file?.name || existingFullName || undefined;
  const attachmentExt = getAttachmentExt(file?.name || existingFullName);
  const hasAttachment = !!displayName;
  const AttachmentIcon = isImageAttachment(file?.name || existingFullName) ? FileImage : FileText;

  const isDataChanged = certificateToUpdate
    ? validFrom !== certificateToUpdate.validFrom.slice(0, 10) ||
      validTo !== certificateToUpdate.validTo.slice(0, 10) ||
      (requestNumber.trim() || null) !== certificateToUpdate.requestNumber ||
      (officeReferenceNumber.trim() || null) !== certificateToUpdate.officeReferenceNumber ||
      (issuedNumber.trim() || null) !== certificateToUpdate.issuedNumber ||
      (noticeDate || null) !== (certificateToUpdate.noticeDate ? certificateToUpdate.noticeDate.slice(0, 10) : null) ||
      (notes.trim() || null) !== certificateToUpdate.notes ||
      !!file ||
      removeExistingFile
    : true;

  const isReadyToSubmit = !!validFrom && !!validTo && (isUpdate ? isDataChanged : true);

  return (
    <Modal opened={opened} onClose={handleClose} title={title}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <DatePickerInput
            value={validFrom}
            onChange={setValidFrom}
            label={translate("Valid from", "ساري من")}
            placeholder={translate("Select start date", "اختر تاريخ البداية")}
            clearable={false}
            maxDate={validTo ?? undefined}
            required
          />
          <DatePickerInput
            value={validTo}
            onChange={setValidTo}
            label={translate("Valid to", "ساري إلى")}
            placeholder={translate("Select end date", "اختر تاريخ النهاية")}
            clearable={false}
            minDate={validFrom ?? undefined}
            required
          />
        </div>

        <TextInput
          value={requestNumber}
          onChange={(e) => setRequestNumber(e.target.value)}
          label={translate("Request number", "رقم الطلب")}
          placeholder={translate("Optional", "اختياري")}
        />
        <TextInput
          value={officeReferenceNumber}
          onChange={(e) => setOfficeReferenceNumber(e.target.value)}
          label={translate("Office reference number", "الرقم المرجعي")}
          placeholder={translate("Optional", "اختياري")}
        />
        <TextInput
          value={issuedNumber}
          onChange={(e) => setIssuedNumber(e.target.value)}
          label={translate("Issued number", "رقم الصادر")}
          placeholder={translate("Optional", "اختياري")}
        />
        <DatePickerInput
          value={noticeDate}
          onChange={setNoticeDate}
          label={translate("Notice date", "تاريخ الإخطار")}
          placeholder={translate("Optional", "اختياري")}
          clearable
        />
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          label={translate("Notes", "ملاحظات")}
          placeholder={translate("Optional", "اختياري")}
          minRows={2}
          autosize
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-gray-700">
              {translate("Attachment", "المرفق")}
            </span>
            <span className="text-xs text-gray-500">
              {translate("Optional · PDF or image", "اختياري · PDF أو صورة")}
            </span>
          </div>

          {hasAttachment ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-gray-50/80 px-3 py-2.5">
              <div className="bg-haze-50 text-haze-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                <AttachmentIcon size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900" title={fullNameTitle}>
                  {displayName}
                </p>
                <p className="text-xs text-gray-500">
                  {file
                    ? translate("New file selected", "تم اختيار ملف جديد")
                    : attachmentExt
                      ? translate(`${attachmentExt} file`, `ملف ${attachmentExt}`)
                      : translate("Attached file", "ملف مرفق")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <FileButton resetRef={resetFileRef} onChange={handleFileChange} accept={ACCEPT}>
                  {(props) => (
                    <ActionIcon
                      {...props}
                      variant="light"
                      color="haze"
                      radius="md"
                      aria-label={translate("Replace file", "استبدال الملف")}
                    >
                      <RefreshCw size={14} />
                    </ActionIcon>
                  )}
                </FileButton>
                {(hadExistingFile || !!file) && (
                  <ActionIcon
                    type="button"
                    variant="light"
                    color="clay"
                    radius="md"
                    aria-label={translate("Remove file", "إزالة الملف")}
                    onClick={() => {
                      if (file) {
                        setFile(null);
                        resetFileRef.current?.();
                        return;
                      }
                      handleRemoveExistingFile();
                    }}
                  >
                    <Trash2 size={14} />
                  </ActionIcon>
                )}
              </div>
            </div>
          ) : (
            <FileButton resetRef={resetFileRef} onChange={handleFileChange} accept={ACCEPT}>
              {(props) => (
                <button
                  {...props}
                  type="button"
                  className="border-haze-200 hover:border-haze-300 hover:bg-haze-50/40 flex w-full items-center gap-3 rounded-xl border border-dashed bg-white px-3 py-3 text-start transition-colors"
                >
                  <div className="bg-haze-50 text-haze-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                    <Upload size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {translate("Choose a file", "اختر ملفاً")}
                    </p>
                    <p className="text-xs text-gray-500">
                      {translate("PDF, JPEG, PNG, or WEBP", "PDF أو JPEG أو PNG أو WEBP")}
                    </p>
                  </div>
                </button>
              )}
            </FileButton>
          )}

          {removeExistingFile && !file && (
            <p className="text-xs text-clay-600">
              {translate("The current attachment will be removed on save.", "سيتم إزالة المرفق الحالي عند الحفظ.")}
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <Button variant="light" color="dark" radius="md" onClick={handleClose} fullWidth disabled={mutation.isPending}>
            {translation.cancel}
          </Button>
          <Button
            type="submit"
            color="haze"
            radius="md"
            loading={mutation.isPending}
            disabled={!isReadyToSubmit}
            fullWidth
          >
            {isUpdate ? translate("Save changes", "حفظ التعديلات") : translate("Add certificate", "إضافة الشهادة")}
          </Button>
        </div>

        {error && <ErrorAlert error={error} />}
      </form>
    </Modal>
  );
}
