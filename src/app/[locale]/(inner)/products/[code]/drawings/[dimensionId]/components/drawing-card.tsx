"use client";

import { useEffect, useRef, useState } from "react";
import { ActionIcon, Loader, Tooltip } from "@mantine/core";
import { Download, Eye, Pencil, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import {
  getProductDimensionDrawingKind,
  isPreviewableDrawingKind,
  PRODUCT_DIMENSION_DRAWING_KINDS,
} from "@/lib/constants/enums/derived/product-dimension-drawing-kinds";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import type { ProductDimensionDrawing } from "@/types/product";
import ProductDimensionDrawingKindIcon from "@/components/global/product-dimension-drawing-kind-icon";
import useDrawingBlobUrl from "./use-drawing-blob-url";

type Props = {
  drawing: ProductDimensionDrawing;
  productCode: string;
  dimensionId: string;
  canUpdate: boolean;
  canDelete: boolean;
  downloading: boolean;
  onPreview: (drawing: ProductDimensionDrawing) => void;
  onDownload: (drawing: ProductDimensionDrawing) => void;
  onRename: (drawing: ProductDimensionDrawing) => void;
  onDelete: (drawing: ProductDimensionDrawing) => void;
};

export default function DrawingCard({
  drawing,
  productCode,
  dimensionId,
  canUpdate,
  canDelete,
  downloading,
  onPreview,
  onDownload,
  onRename,
  onDelete,
}: Props) {
  const { locale, translate } = useI18n();

  const kind = getProductDimensionDrawingKind(drawing.originalFilename);
  const previewable = isPreviewableDrawingKind(kind);
  const isImage = kind === PRODUCT_DIMENSION_DRAWING_KINDS.IMAGE;
  const extension = drawing.originalFilename.split(".").pop()?.toUpperCase() ?? "";

  // Thumbnails load only once the card scrolls into view.
  const previewRef = useRef<HTMLButtonElement | HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isImage || !previewRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(previewRef.current);
    return () => observer.disconnect();
  }, [isImage]);

  const thumbnail = useDrawingBlobUrl({ productCode, dimensionId, drawingId: drawing.id, enabled: isImage && visible });

  const previewArea = (
    <>
      {isImage && thumbnail.url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail.url} alt={drawing.title} className="h-full w-full object-cover" />
      ) : isImage && thumbnail.loading ? (
        <Loader size="sm" color="haze" />
      ) : (
        <div className="flex flex-col items-center gap-2 text-gray-400">
          <ProductDimensionDrawingKindIcon kind={kind} size={36} strokeWidth={1.5} />
        </div>
      )}
      <span className="absolute start-2 top-2 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-gray-600 shadow-sm">
        {extension}
      </span>
    </>
  );

  const previewClassName = "relative flex h-40 w-full items-center justify-center overflow-hidden bg-gray-50";

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
      {previewable ? (
        <button
          ref={previewRef as React.RefObject<HTMLButtonElement>}
          type="button"
          onClick={() => onPreview(drawing)}
          className={`${previewClassName} cursor-pointer`}
          aria-label={translate("Preview", "معاينة")}
        >
          {previewArea}
        </button>
      ) : (
        <div ref={previewRef as React.RefObject<HTMLDivElement>} className={previewClassName}>
          {previewArea}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 p-3">
        <div className="flex flex-col gap-1">
          <p className="truncate text-sm font-medium text-gray-900" title={drawing.title}>
            {drawing.title}
          </p>
          <p className="truncate text-xs text-gray-500" title={drawing.originalFilename}>
            {drawing.originalFilename}
          </p>
          <p className="mt-0.5 text-xs text-gray-400">{formatDateAndTime(drawing.createdAt, locale)}</p>
        </div>

        <div className="mt-auto flex items-center gap-1">
          {previewable && (
            <Tooltip withArrow label={translate("Preview", "معاينة")}>
              <ActionIcon
                variant="light"
                color="haze"
                radius="md"
                onClick={() => onPreview(drawing)}
                aria-label={translate("Preview", "معاينة")}
              >
                <Eye size={14} />
              </ActionIcon>
            </Tooltip>
          )}
          <Tooltip withArrow label={translate("Download", "تنزيل")}>
            <ActionIcon
              variant="light"
              color="haze"
              radius="md"
              loading={downloading}
              onClick={() => onDownload(drawing)}
              aria-label={translate("Download", "تنزيل")}
            >
              <Download size={14} />
            </ActionIcon>
          </Tooltip>
          <div className="ms-auto flex items-center gap-1">
            {canUpdate && (
              <Tooltip withArrow label={translate("Edit title", "تعديل العنوان")}>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  radius="md"
                  onClick={() => onRename(drawing)}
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
                  onClick={() => onDelete(drawing)}
                  aria-label={translate("Delete", "حذف")}
                >
                  <Trash2 size={14} />
                </ActionIcon>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
