/** Keep aligned with erp-server `src/utils/helpers/product-dimension-drawing-file.ts`. */
export const PRODUCT_DIMENSION_DRAWING_EXTENSIONS = [
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".dxf",
  ".sldprt",
  ".sldasm",
  ".slddrw",
] as const;

export const PRODUCT_DIMENSION_DRAWING_ACCEPT = PRODUCT_DIMENSION_DRAWING_EXTENSIONS.join(",");
export const PRODUCT_DIMENSION_DRAWING_MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH = 200;

/** Dropzone accept map. CAD files have no reliable MIME type, so their extensions are matched under a generic type. */
export const PRODUCT_DIMENSION_DRAWING_DROPZONE_ACCEPT: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/octet-stream": [".dxf", ".sldprt", ".sldasm", ".slddrw"],
};

/** Human-readable size, e.g. `2.4 MB`. */
export function formatDrawingFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** File name without its extension, used to prefill the title. */
export function stripDrawingExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

export function isAllowedDrawingFile(name: string): boolean {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return false;
  const ext = name.slice(dot).toLowerCase();
  return (PRODUCT_DIMENSION_DRAWING_EXTENSIONS as readonly string[]).includes(ext);
}
