"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActionIcon, Button, Loader, TextInput } from "@mantine/core";
import { Dropzone, type FileRejection, type FileWithPath } from "@mantine/dropzone";
import { toast } from "sonner";
import { Check, CircleAlert, CloudUpload, FileX, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import productsApi from "@/lib/api/products";
import { queryKeys } from "@/lib/api/query-keys";
import getErrorMessage from "@/lib/helpers/get-error-message";
import {
  formatDrawingFileSize,
  isAllowedDrawingFile,
  PRODUCT_DIMENSION_DRAWING_DROPZONE_ACCEPT,
  PRODUCT_DIMENSION_DRAWING_MAX_FILE_SIZE,
  PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH,
  stripDrawingExtension,
} from "@/lib/constants/product-dimension-drawings";
import { getProductDimensionDrawingKind } from "@/lib/constants/enums/derived/product-dimension-drawing-kinds";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";
import ProductDimensionDrawingKindIcon from "@/components/global/product-dimension-drawing-kind-icon";

type Props = {
  opened: boolean;
  close: () => void;
  productCode: string;
  dimensionId: string;
};

type QueueStatus = "pending" | "uploading" | "done" | "error";

type QueueItem = {
  id: string;
  file: File;
  title: string;
  status: QueueStatus;
  error: string;
};

export default function ProductDimensionDrawingUploadModal({ opened, close, productCode, dimensionId }: Props) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [rejections, setRejections] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const nextId = useRef(0);

  const pendingItems = queue.filter((item) => item.status === "pending" || item.status === "error");
  const canUpload = !uploading && pendingItems.length > 0 && pendingItems.every((item) => item.title.trim());

  function rejectionMessage(name: string, reason: "size" | "type") {
    return reason === "size"
      ? translate(`${name}: larger than 10 MB.`, `${name}: يتجاوز 10 ميجابايت.`)
      : translate(`${name}: file type is not allowed.`, `${name}: نوع الملف غير مسموح به.`);
  }

  function handleDrop(files: FileWithPath[]) {
    const accepted: QueueItem[] = [];
    const rejected: string[] = [];

    for (const file of files) {
      if (!isAllowedDrawingFile(file.name)) rejected.push(rejectionMessage(file.name, "type"));
      else if (file.size > PRODUCT_DIMENSION_DRAWING_MAX_FILE_SIZE) rejected.push(rejectionMessage(file.name, "size"));
      else {
        nextId.current += 1;
        accepted.push({
          id: String(nextId.current),
          file,
          title: stripDrawingExtension(file.name).slice(0, PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH),
          status: "pending",
          error: "",
        });
      }
    }

    setRejections(rejected);
    if (accepted.length) setQueue((prev) => [...prev, ...accepted]);
  }

  function handleReject(fileRejections: FileRejection[]) {
    setRejections(
      fileRejections.map(({ file, errors }) =>
        rejectionMessage(file.name, errors.some((error) => error.code === "file-too-large") ? "size" : "type"),
      ),
    );
  }

  function updateItem(id: string, patch: Partial<QueueItem>) {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function removeItem(id: string) {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleUpload() {
    setUploading(true);
    setRejections([]);
    let uploadedCount = 0;
    let failedCount = 0;

    for (const item of pendingItems) {
      updateItem(item.id, { status: "uploading", error: "" });
      try {
        await productsApi.addDimensionDrawing({
          privateRequest,
          code: productCode,
          dimensionId,
          title: item.title.trim(),
          file: item.file,
        });
        uploadedCount += 1;
        updateItem(item.id, { status: "done" });
      } catch (error) {
        failedCount += 1;
        updateItem(item.id, { status: "error", error: getErrorMessage(locale, error) });
      }
    }

    setUploading(false);
    if (uploadedCount > 0) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.dimensionDrawings(productCode, dimensionId) });
      toast.success(
        translate(
          `${uploadedCount} drawing(s) uploaded successfully.`,
          `تم رفع ${uploadedCount} رسم بنجاح.`,
        ),
      );
    }
    if (failedCount === 0) handleClose();
  }

  function handleClose() {
    if (uploading) return;
    close();
    setTimeout(() => {
      setQueue([]);
      setRejections([]);
    }, 250);
  }

  return (
    <Modal opened={opened} onClose={handleClose} size="lg" title={translate("Upload drawings", "رفع الرسومات")}>
      <div className="flex flex-col gap-4">
        <Dropzone
          onDrop={handleDrop}
          onReject={handleReject}
          accept={PRODUCT_DIMENSION_DRAWING_DROPZONE_ACCEPT}
          maxSize={PRODUCT_DIMENSION_DRAWING_MAX_FILE_SIZE}
          disabled={uploading}
          radius="lg"
          className="border-haze-200! bg-haze-50/40! border-2 border-dashed"
        >
          <div className="pointer-events-none flex min-h-36 flex-col items-center justify-center gap-2 text-center">
            <Dropzone.Accept>
              <CloudUpload size={40} strokeWidth={1.5} className="text-haze-600" />
            </Dropzone.Accept>
            <Dropzone.Reject>
              <FileX size={40} strokeWidth={1.5} className="text-clay-600" />
            </Dropzone.Reject>
            <Dropzone.Idle>
              <CloudUpload size={40} strokeWidth={1.5} className="text-haze-600" />
            </Dropzone.Idle>
            <p className="text-sm font-medium text-gray-800">
              {translate("Drag files here or click to browse", "اسحب الملفات هنا أو انقر للاختيار")}
            </p>
            <p className="text-xs text-gray-500">
              {translate(
                "PDF, JPEG, PNG, WEBP, DXF, SLDPRT, SLDASM, or SLDDRW, up to 10 MB each",
                "PDF أو JPEG أو PNG أو WEBP أو DXF أو SLDPRT أو SLDASM أو SLDDRW، حتى 10 ميجابايت لكل ملف",
              )}
            </p>
          </div>
        </Dropzone>

        {rejections.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {rejections.map((message) => (
              <ErrorAlert key={message} error={message} />
            ))}
          </div>
        )}

        {queue.length > 0 && (
          <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {queue.map((item) => {
              const kind = getProductDimensionDrawingKind(item.file.name);
              const editable = item.status === "pending" || item.status === "error";

              return (
                <li key={item.id} className="flex flex-col gap-1.5 rounded-xl border border-gray-200 bg-gray-50/80 p-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-haze-50 text-haze-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                      <ProductDimensionDrawingKindIcon kind={kind} size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      {editable ? (
                        <TextInput
                          value={item.title}
                          onChange={(e) => updateItem(item.id, { title: e.target.value })}
                          size="xs"
                          maxLength={PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH}
                          placeholder={translate("Enter drawing title", "أدخل عنوان الرسم")}
                          aria-label={translate("Title", "العنوان")}
                          error={!item.title.trim()}
                        />
                      ) : (
                        <p className="truncate text-sm font-medium text-gray-900">{item.title}</p>
                      )}
                      <p className="mt-0.5 truncate text-xs text-gray-500" dir="ltr" title={item.file.name}>
                        {item.file.name} ({formatDrawingFileSize(item.file.size)})
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      {item.status === "uploading" && <Loader size="sm" color="haze" />}
                      {item.status === "done" && <Check size={18} className="text-teal-600" />}
                      {item.status === "error" && <CircleAlert size={18} className="text-clay-600" />}
                      {editable && !uploading && (
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          radius="md"
                          onClick={() => removeItem(item.id)}
                          aria-label={translate("Remove", "إزالة")}
                        >
                          <X size={14} />
                        </ActionIcon>
                      )}
                    </div>
                  </div>
                  {item.status === "error" && item.error && <p className="text-clay-600 text-xs">{item.error}</p>}
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex gap-2">
          <Button variant="light" color="dark" radius="md" onClick={handleClose} disabled={uploading} fullWidth>
            {translation.cancel}
          </Button>
          <Button color="haze" radius="md" onClick={handleUpload} loading={uploading} disabled={!canUpload} fullWidth>
            {pendingItems.length > 1
              ? translate(`Upload ${pendingItems.length} files`, `رفع ${pendingItems.length} ملفات`)
              : translate("Upload", "رفع")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
