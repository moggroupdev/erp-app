"use client";

import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const LONG_TEXT_LENGTH = 120;

export function isEmptyPreviewValue(value: unknown) {
  return value === null || value === undefined || value === "";
}

type PreviewValueProps = {
  value: unknown;
  /** Inherit text color from the parent (for values rendered inside tinted chips). */
  plain?: boolean;
};

/** Readable rendering of one snapshot value inside the preview drawer. */
export default function PreviewValue({ value, plain = false }: PreviewValueProps) {
  const { locale, translate } = useI18n();
  const color = (className: string) => (plain ? "" : className);

  if (isEmptyPreviewValue(value)) {
    return <span className={plain ? "opacity-60" : "text-gray-400"}>{translate("Empty", "فارغ")}</span>;
  }

  if (typeof value === "boolean") {
    return <span className={`font-medium ${color("text-gray-800")}`}>{value ? translate("Yes", "نعم") : translate("No", "لا")}</span>;
  }

  if (typeof value === "number") {
    return <span className="font-mono tabular-nums">{value}</span>;
  }

  if (typeof value === "object") {
    return (
      <pre
        dir="ltr"
        className={`max-h-40 overflow-auto rounded-md bg-white/70 p-2 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap ${color("text-gray-700")}`}
      >
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }

  const text = String(value);

  if (ISO_DATE_PATTERN.test(text)) {
    const date = new Date(text);
    if (!Number.isNaN(date.getTime())) {
      return <span className="tabular-nums">{formatDateAndTime(date, locale)}</span>;
    }
  }

  if (text.length > LONG_TEXT_LENGTH) {
    return <p className={`text-sm leading-relaxed break-words whitespace-pre-wrap ${color("text-gray-700")}`}>{text}</p>;
  }

  return <span className="break-all">{text}</span>;
}
