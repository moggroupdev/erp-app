"use client";

import type { MouseEvent, ReactNode } from "react";
import { CloseButton, TextInput } from "@mantine/core";
import { Search } from "lucide-react";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductDimension } from "@/types/product";

// `!` is needed because Mantine's unlayered cell padding overrides Tailwind utilities.
export const TABLE_CLASS_NAME = "w-full table-fixed text-xs [&_td]:align-top [&_th]:py-1.5! [&_th]:text-xs";
// Spreadsheet-style cell: the input has no border, the whole cell is tinted on focus.
export const INPUT_CELL_CLASS_NAME = "cursor-text transition-colors focus-within:bg-teal-50/60";
export const CELL_INPUT_STYLES = {
  input: { minHeight: 0, height: "auto", padding: 0, border: 0, fontSize: "inherit", lineHeight: "inherit" },
} as const;

export function focusCellInput(event: MouseEvent<HTMLElement>) {
  event.currentTarget.querySelector("input")?.focus();
}

export function PlanItemSearch({
  value,
  onChange,
  resultCount,
}: {
  value: string;
  onChange: (value: string) => void;
  resultCount: number;
}) {
  const { translate } = useI18n();
  return (
    <div className="flex flex-col gap-2 border-t border-gray-100 pt-2">
      <TextInput
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={translate("Search by name, code, or serial number", "ابحث بالاسم أو الكود أو الرقم المسلسل")}
        aria-label={translate("Search items", "البحث في البنود")}
        leftSection={<Search size={14} />}
        rightSection={
          value ? (
            <CloseButton size="sm" onClick={() => onChange("")} aria-label={translate("Clear search", "مسح البحث")} />
          ) : null
        }
        size="xs"
        className="w-full"
      />
      {value.trim() ? (
        <span className="text-xs text-gray-500 tabular-nums">
          {resultCount === 1
            ? translate("1 result", "نتيجة واحدة")
            : translate(`${resultCount} results`, `${resultCount} نتائج`)}
        </span>
      ) : null}
    </div>
  );
}

/** Code and unit count on top, then title with dimension, then the contract item title. */
export function PlanProductHeading({
  product,
  meta,
  muted = false,
}: {
  product: {
    productCode: string;
    productTitle: string;
    productDimension: Pick<ProductDimension, "length" | "depth" | "diameter" | "height"> | null;
    contractItemTitle: string | null;
  };
  meta?: ReactNode;
  muted?: boolean;
}) {
  const { translation } = useI18n();
  const contractItemTitle = product.contractItemTitle?.trim();
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-1.5 text-gray-500">
        <span className="font-mono">{product.productCode}</span>
        {meta ? (
          <>
            <span className="text-gray-300">·</span>
            <span>{meta}</span>
          </>
        ) : null}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2">
        <span className={`font-semibold ${muted ? "text-gray-500" : "text-gray-900"}`}>{product.productTitle}</span>
        {product.productDimension ? (
          <span className="text-gray-500">
            {formatDimensionLabel(product.productDimension, translation.productDimensionUnit)}
          </span>
        ) : null}
      </div>
      {contractItemTitle ? <p className="mt-1 text-xs leading-relaxed text-gray-600">{contractItemTitle}</p> : null}
    </div>
  );
}

export function PlanMaterialLabel({
  line,
}: {
  line: { materialCode: string; materialTitle: string; contractItemTitle: string | null };
}) {
  const contractItemTitle = line.contractItemTitle?.trim();
  return (
    <>
      <div className="font-mono text-xs text-gray-500">{line.materialCode}</div>
      <div className="text-sm">{line.materialTitle}</div>
      {contractItemTitle ? <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{contractItemTitle}</p> : null}
    </>
  );
}
