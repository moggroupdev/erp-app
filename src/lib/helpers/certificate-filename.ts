/** Repair Multer/Latin-1 mojibake so Arabic (and similar) filenames display correctly. */
export function repairUtf8MojibakeFilename(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  try {
    const bytes = Uint8Array.from(trimmed, (char) => char.charCodeAt(0) & 0xff);
    const repaired = new TextDecoder("utf-8").decode(bytes);
    const repairedHasArabic = /[\u0600-\u06FF]/.test(repaired);
    const rawHasArabic = /[\u0600-\u06FF]/.test(trimmed);
    if (repairedHasArabic && !rawHasArabic) return repaired;
    return trimmed;
  } catch {
    return trimmed;
  }
}

/** Short readable label for table cells; keeps the extension when truncating. */
export function formatCertificateAttachmentLabel(
  originalFilename: string | null | undefined,
  fallback: string,
  maxLength = 36,
): string {
  if (!originalFilename?.trim()) return fallback;
  const name = repairUtf8MojibakeFilename(originalFilename);
  if (name.length <= maxLength) return name;

  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot) : "";
  const keep = Math.max(8, maxLength - ext.length - 1);
  return `${name.slice(0, keep)}...${ext}`;
}
