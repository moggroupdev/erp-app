import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

/**
 * Derived from the file extension (no DB column). Keep aligned with erp-server
 * `PRODUCT_DIMENSION_DRAWING_KIND_VALUES`; `all` is the archive filter for every drawing.
 */
export const PRODUCT_DIMENSION_DRAWING_KIND_VALUES = ["all", "pdf", "image", "dxf", "sldprt", "sldasm", "slddrw"] as const;

export type ProductDimensionDrawingKind = (typeof PRODUCT_DIMENSION_DRAWING_KIND_VALUES)[number];

export const PRODUCT_DIMENSION_DRAWING_KINDS = Object.fromEntries(
  PRODUCT_DIMENSION_DRAWING_KIND_VALUES.map((kind) => [kind.toUpperCase(), kind]),
) as {
  [K in Uppercase<ProductDimensionDrawingKind>]: Lowercase<K>;
};

// ================ Labels ================

export const PRODUCT_DIMENSION_DRAWING_KIND_LABELS: LocalizedEntity<ProductDimensionDrawingKind> = {
  all: { value: "all", label: { en: "All", ar: "الكل" } },
  pdf: { value: "pdf", label: { en: "PDFs", ar: "ملفات PDF" } },
  image: { value: "image", label: { en: "Images", ar: "الصور" } },
  dxf: { value: "dxf", label: { en: "DXF", ar: "DXF" } },
  sldprt: { value: "sldprt", label: { en: "SLDPRT", ar: "SLDPRT" } },
  sldasm: { value: "sldasm", label: { en: "SLDASM", ar: "SLDASM" } },
  slddrw: { value: "slddrw", label: { en: "SLDDRW", ar: "SLDDRW" } },
};

export const PRODUCT_DIMENSION_DRAWING_KIND_LABELS_LIST = Object.values(PRODUCT_DIMENSION_DRAWING_KIND_LABELS);

// ================ Helpers ================

export function getProductDimensionDrawingKindLabel(kind: ProductDimensionDrawingKind, locale: Locale) {
  return translate(
    locale,
    PRODUCT_DIMENSION_DRAWING_KIND_LABELS[kind].label.en,
    PRODUCT_DIMENSION_DRAWING_KIND_LABELS[kind].label.ar,
  );
}

export function isValidProductDimensionDrawingKind(kind: string | null): kind is ProductDimensionDrawingKind {
  return PRODUCT_DIMENSION_DRAWING_KIND_VALUES.includes(kind as ProductDimensionDrawingKind);
}

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

/** Kind of a single file (never `all`); null when the extension is not an allowed drawing type. */
export function getProductDimensionDrawingKind(filename: string): Exclude<ProductDimensionDrawingKind, "all"> | null {
  const dot = filename.lastIndexOf(".");
  if (dot < 0) return null;
  const ext = filename.slice(dot).toLowerCase();
  if (ext === ".pdf") return PRODUCT_DIMENSION_DRAWING_KINDS.PDF;
  if (IMAGE_EXTENSIONS.includes(ext)) return PRODUCT_DIMENSION_DRAWING_KINDS.IMAGE;
  if (ext === ".dxf") return PRODUCT_DIMENSION_DRAWING_KINDS.DXF;
  if (ext === ".sldprt") return PRODUCT_DIMENSION_DRAWING_KINDS.SLDPRT;
  if (ext === ".sldasm") return PRODUCT_DIMENSION_DRAWING_KINDS.SLDASM;
  if (ext === ".slddrw") return PRODUCT_DIMENSION_DRAWING_KINDS.SLDDRW;
  return null;
}

/** PDFs and images can be shown inside the browser. */
export function isPreviewableDrawingKind(kind: ProductDimensionDrawingKind | null) {
  return kind === PRODUCT_DIMENSION_DRAWING_KINDS.PDF || kind === PRODUCT_DIMENSION_DRAWING_KINDS.IMAGE;
}
