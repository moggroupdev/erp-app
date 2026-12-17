"use client";

import { Button } from "@mantine/core";
import { Download } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import getErrorMessage from "@/lib/helpers/get-error-message";
import {
  getProductDimensionDrawingKind,
  PRODUCT_DIMENSION_DRAWING_KINDS,
} from "@/lib/constants/enums/derived/product-dimension-drawing-kinds";
import type { ProductDimensionDrawing } from "@/types/product";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";
import LoadingSection from "@/components/ui/sections/loading";
import useDrawingBlobUrl from "./use-drawing-blob-url";

type Props = {
  drawing: ProductDimensionDrawing | null;
  onClose: () => void;
  productCode: string;
  dimensionId: string;
  downloading: boolean;
  onDownload: (drawing: ProductDimensionDrawing) => void;
};

export default function DrawingPreviewModal({ drawing, onClose, productCode, dimensionId, downloading, onDownload }: Props) {
  const { locale, translate } = useI18n();

  const kind = drawing ? getProductDimensionDrawingKind(drawing.originalFilename) : null;
  const isPdf = kind === PRODUCT_DIMENSION_DRAWING_KINDS.PDF;

  const file = useDrawingBlobUrl({
    productCode,
    dimensionId,
    drawingId: drawing?.id ?? "",
    enabled: !!drawing,
  });

  return (
    <Modal opened={!!drawing} onClose={onClose} title={drawing?.title ?? ""} size="90%">
      {drawing && (
        <div className="flex flex-col gap-3">
          <div className="flex h-[70vh] items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
            {file.error ? (
              <div className="p-4">
                <ErrorAlert error={getErrorMessage(locale, file.error)} />
              </div>
            ) : file.url ? (
              isPdf ? (
                <iframe src={file.url} title={drawing.title} className="h-full w-full border-0" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={file.url} alt={drawing.title} className="max-h-full max-w-full object-contain" />
              )
            ) : (
              <LoadingSection message={translate("Loading file", "جاري تحميل الملف")} />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs text-gray-500" dir="ltr" title={drawing.originalFilename}>
              {drawing.originalFilename}
            </p>
            <div className="flex gap-2">
              <Button variant="light" color="dark" radius="md" onClick={onClose}>
                {translate("Close", "إغلاق")}
              </Button>
              <Button
                color="haze"
                radius="md"
                leftSection={<Download size={14} />}
                loading={downloading}
                onClick={() => onDownload(drawing)}
              >
                {translate("Download", "تنزيل")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
