"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ActionIcon, Button, FileButton, TextInput, Tooltip } from "@mantine/core";
import { Check, Download, FileText, Pencil, Trash2, Upload, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import useHasPermission from "@/hooks/use-has-permission";
import productsApi from "@/lib/api/products";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import {
  PRODUCT_DIMENSION_DRAWING_ACCEPT,
  PRODUCT_DIMENSION_DRAWING_MAX_FILE_SIZE,
  PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH,
  isAllowedDrawingFile,
} from "@/lib/constants/product-dimension-drawings";
import type { ProductDimension, ProductDimensionDrawing } from "@/types/product";
import Modal from "@/components/ui/modal";
import DeleteModal from "@/components/ui/delete-modal";
import ErrorAlert from "@/components/ui/error-alert";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";

type Props = {
  opened: boolean;
  close: () => void;
  productCode: string;
  dimension: ProductDimension | null;
};

export default function ProductDimensionDrawingsModal({ opened, close, productCode, dimension }: Props) {
  const { locale, translate, translation } = useI18n();
  const queryClient = useQueryClient();
  const privateRequest = usePrivateRequest();
  const resetFileRef = useRef<() => void>(null);

  const canRead = useHasPermission(PERMISSIONS.READ_PRODUCT_DIMENSION_DRAWINGS);
  const canAdd = useHasPermission(PERMISSIONS.ADD_PRODUCT_DIMENSION_DRAWING);
  const canUpdate = useHasPermission(PERMISSIONS.UPDATE_PRODUCT_DIMENSION_DRAWING);
  const canDelete = useHasPermission(PERMISSIONS.DELETE_PRODUCT_DIMENSION_DRAWING);

  const dimensionId = dimension?.id ?? "";

  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [drawingToDelete, setDrawingToDelete] = useState<ProductDimensionDrawing | null>(null);

  const drawingsKey = queryKeys.products.dimensionDrawings(productCode, dimensionId);

  const drawingsQuery = useQuery({
    queryKey: drawingsKey,
    queryFn: ({ signal }) => productsApi.listDimensionDrawings({ privateRequest, code: productCode, dimensionId, signal }),
    staleTime: staleTimes.products,
    enabled: opened && !!dimension && canRead,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      productsApi.addDimensionDrawing({ privateRequest, code: productCode, dimensionId, title: title.trim(), file: file! }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: drawingsKey });
      resetUploadForm();
    },
  });

  const renameMutation = useMutation({
    mutationFn: ({ drawingId, nextTitle }: { drawingId: string; nextTitle: string }) =>
      productsApi.updateDimensionDrawingTitle({
        privateRequest,
        code: productCode,
        dimensionId,
        drawingId,
        title: nextTitle,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: drawingsKey });
      setEditingId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (drawingId: string) =>
      productsApi.deleteDimensionDrawing({ privateRequest, code: productCode, dimensionId, drawingId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: drawingsKey });
      setDrawingToDelete(null);
    },
  });

  const downloadMutation = useMutation({
    mutationFn: (drawing: ProductDimensionDrawing) =>
      productsApi.downloadDimensionDrawingFile({
        privateRequest,
        code: productCode,
        dimensionId,
        drawingId: drawing.id,
        originalFilename: drawing.originalFilename,
      }),
  });

  function resetUploadForm() {
    setTitle("");
    setFile(null);
    setValidationError("");
    resetFileRef.current?.();
    addMutation.reset();
  }

  function handleClose() {
    close();
    setTimeout(() => {
      resetUploadForm();
      setEditingId(null);
      setDrawingToDelete(null);
      renameMutation.reset();
      deleteMutation.reset();
      downloadMutation.reset();
    }, 250);
  }

  function handleFileChange(next: File | null) {
    setValidationError("");
    if (!next) return setFile(null);
    if (!isAllowedDrawingFile(next.name)) {
      resetFileRef.current?.();
      setFile(null);
      return setValidationError(
        translate(
          "Only PDF, image (JPEG, PNG, WEBP), DXF, SLDPRT, SLDASM, or SLDDRW files are allowed.",
          "يُسمح بملفات PDF أو الصور (JPEG، PNG، WEBP) أو DXF أو SLDPRT أو SLDASM أو SLDDRW فقط.",
        ),
      );
    }
    if (next.size > PRODUCT_DIMENSION_DRAWING_MAX_FILE_SIZE) {
      resetFileRef.current?.();
      setFile(null);
      return setValidationError(translate("The file must be 10 MB or smaller.", "يجب ألا يتجاوز حجم الملف 10 ميجابايت."));
    }
    setFile(next);
  }

  function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setValidationError("");
    if (!title.trim()) return setValidationError(translate("Please enter a title.", "يرجى إدخال عنوان."));
    if (!file) return setValidationError(translate("Please choose a file.", "يرجى اختيار ملف."));
    addMutation.mutate();
  }

  function startEdit(drawing: ProductDimensionDrawing) {
    renameMutation.reset();
    setEditingId(drawing.id);
    setEditTitle(drawing.title);
  }

  function saveEdit(drawing: ProductDimensionDrawing) {
    const next = editTitle.trim();
    if (!next || next === drawing.title) return setEditingId(null);
    renameMutation.mutate({ drawingId: drawing.id, nextTitle: next });
  }

  function handleCloseDelete() {
    setDrawingToDelete(null);
    deleteMutation.reset();
  }

  const drawings = drawingsQuery.data ?? [];
  const loading = drawingsQuery.isFetching;
  const listError = drawingsQuery.error ? getErrorMessage(locale, drawingsQuery.error) : "";
  const actionError =
    (renameMutation.error && getErrorMessage(locale, renameMutation.error)) ||
    (downloadMutation.error && getErrorMessage(locale, downloadMutation.error)) ||
    "";
  const uploadError = validationError || (addMutation.error ? getErrorMessage(locale, addMutation.error) : "");
  const dimensionLabel = dimension ? formatDimensionLabelText(dimension, translation.productDimensionUnit) : "";

  return (
    <>
      <DeleteModal
        opened={!!drawingToDelete}
        onClose={handleCloseDelete}
        title={translate("Delete drawing", "حذف الرسم")}
        subTitle={translate(
          `Delete "${drawingToDelete?.title ?? ""}"? The file will be removed and this cannot be undone.`,
          `حذف "${drawingToDelete?.title ?? ""}"؟ سيتم حذف الملف ولا يمكن التراجع عن ذلك.`,
        )}
        action={() => {
          if (drawingToDelete) deleteMutation.mutate(drawingToDelete.id);
        }}
        loading={deleteMutation.isPending}
        error={deleteMutation.error ? getErrorMessage(locale, deleteMutation.error) : ""}
      />

      <Modal
        opened={opened}
        onClose={handleClose}
        size="lg"
        title={`${translate("Working drawings", "الرسومات التنفيذية")}${dimensionLabel ? ` (${dimensionLabel})` : ""}`}
      >
        <div className="flex flex-col gap-4">
          {canAdd && (
            <form onSubmit={handleUpload} className="flex flex-col gap-3 rounded-xl border border-gray-200 p-3">
              <TextInput
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                label={translate("Title", "العنوان")}
                placeholder={translate("Enter drawing title", "أدخل عنوان الرسم")}
                maxLength={PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH}
                required
              />

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-gray-700">{translate("File", "الملف")}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <FileButton resetRef={resetFileRef} onChange={handleFileChange} accept={PRODUCT_DIMENSION_DRAWING_ACCEPT}>
                    {(props) => (
                      <Button {...props} variant="light" color="haze" radius="md" leftSection={<Upload size={14} />}>
                        {translate("Choose a file", "اختر ملفاً")}
                      </Button>
                    )}
                  </FileButton>
                  {file && (
                    <span className="min-w-0 flex-1 truncate text-sm text-gray-700" title={file.name}>
                      {file.name}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  {translate(
                    "PDF, JPEG, PNG, WEBP, DXF, SLDPRT, SLDASM, or SLDDRW, up to 10 MB",
                    "PDF أو JPEG أو PNG أو WEBP أو DXF أو SLDPRT أو SLDASM أو SLDDRW، حتى 10 ميجابايت",
                  )}
                </p>
              </div>

              <Button type="submit" color="haze" radius="md" loading={addMutation.isPending} disabled={!title.trim() || !file}>
                {translate("Upload drawing", "رفع الرسم")}
              </Button>

              {uploadError && <ErrorAlert error={uploadError} />}
            </form>
          )}

          {!canRead ? null : loading ? (
            <LoadingSection message={translate("Loading drawings", "جاري تحميل الرسومات")} />
          ) : listError ? (
            <ErrorSection
              errorTitle={translate("An error occurred while loading drawings", "حدث خطأ أثناء تحميل الرسومات")}
              errorMessage={listError}
              button={{ text: translate("Retry", "إعادة المحاولة"), onClick: () => drawingsQuery.refetch() }}
            />
          ) : drawings.length === 0 ? (
            <EmptySection message={translate("No drawings uploaded", "لا توجد رسومات مرفوعة")} />
          ) : (
            <ul className="flex flex-col gap-2">
              {drawings.map((drawing) => {
                const isEditing = editingId === drawing.id;
                const downloading = downloadMutation.isPending && downloadMutation.variables?.id === drawing.id;

                return (
                  <li
                    key={drawing.id}
                    className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-gray-50/80 px-3 py-2.5"
                  >
                    <div className="bg-haze-50 text-haze-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                      <FileText size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <TextInput
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              saveEdit(drawing);
                            }
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          maxLength={PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH}
                          size="xs"
                          autoFocus
                          aria-label={translate("Title", "العنوان")}
                        />
                      ) : (
                        <p className="truncate text-sm font-medium text-gray-900" title={drawing.title}>
                          {drawing.title}
                        </p>
                      )}
                      <p className="truncate text-xs text-gray-500" dir="ltr" title={drawing.originalFilename}>
                        {drawing.originalFilename}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {isEditing ? (
                        <>
                          <ActionIcon
                            variant="light"
                            color="haze"
                            radius="md"
                            loading={renameMutation.isPending}
                            disabled={!editTitle.trim()}
                            onClick={() => saveEdit(drawing)}
                            aria-label={translate("Save title", "حفظ العنوان")}
                          >
                            <Check size={14} />
                          </ActionIcon>
                          <ActionIcon
                            variant="light"
                            color="gray"
                            radius="md"
                            onClick={() => setEditingId(null)}
                            aria-label={translate("Cancel", "إلغاء")}
                          >
                            <X size={14} />
                          </ActionIcon>
                        </>
                      ) : (
                        <>
                          <Tooltip withArrow label={translate("Download", "تنزيل")}>
                            <ActionIcon
                              variant="light"
                              color="haze"
                              radius="md"
                              loading={downloading}
                              onClick={() => downloadMutation.mutate(drawing)}
                              aria-label={translate("Download", "تنزيل")}
                            >
                              <Download size={14} />
                            </ActionIcon>
                          </Tooltip>
                          {canUpdate && (
                            <Tooltip withArrow label={translate("Edit title", "تعديل العنوان")}>
                              <ActionIcon
                                variant="subtle"
                                color="gray"
                                radius="md"
                                onClick={() => startEdit(drawing)}
                                aria-label={translate("Edit title", "تعديل العنوان")}
                              >
                                <Pencil size={14} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                          {canDelete && (
                            <Tooltip withArrow label={translate("Delete", "حذف")}>
                              <ActionIcon
                                variant="subtle"
                                color="clay"
                                radius="md"
                                onClick={() => {
                                  deleteMutation.reset();
                                  setDrawingToDelete(drawing);
                                }}
                                aria-label={translate("Delete", "حذف")}
                              >
                                <Trash2 size={14} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {actionError && <ErrorAlert error={actionError} />}

          <Button variant="light" color="dark" radius="md" onClick={handleClose} fullWidth>
            {translate("Close", "إغلاق")}
          </Button>
        </div>
      </Modal>
    </>
  );
}
