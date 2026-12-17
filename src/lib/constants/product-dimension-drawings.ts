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

export function isAllowedDrawingFile(name: string): boolean {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return false;
  const ext = name.slice(dot).toLowerCase();
  return (PRODUCT_DIMENSION_DRAWING_EXTENSIONS as readonly string[]).includes(ext);
}
