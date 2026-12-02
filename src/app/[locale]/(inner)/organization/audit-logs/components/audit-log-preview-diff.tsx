"use client";

import { ArrowRight, Minus, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import type { AuditLogDetailed } from "@/types/audit-log";
import PreviewValue, { isEmptyPreviewValue } from "./audit-log-preview-value";

type AuditLogPreviewDiffProps = {
  log: AuditLogDetailed;
};

type Tone = "before" | "after";

const COMPACT_MAX_LENGTH = 28;

/** Short scalars read best inline as `before -> after`; long text, ids and objects get a stacked diff block. */
function isCompactValue(value: unknown) {
  if (value === null || value === undefined || typeof value === "boolean" || typeof value === "number") return true;
  if (typeof value === "string") return value.length <= COMPACT_MAX_LENGTH && !value.includes("\n");
  return false;
}

function humanizeColumn(column: string) {
  const spaced = column.replace(/_/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Changed columns for update previews. The full detail page keeps SnapshotDiffTable. */
export default function AuditLogPreviewDiff({ log }: AuditLogPreviewDiffProps) {
  const columns = log.changedColumns ?? [];

  if (columns.length === 0) return null;

  return (
    <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
      {columns.map((column) => {
        const before = log.oldRow?.[column];
        const after = log.newRow?.[column];

        return (
          <li key={column}>
            {isCompactValue(before) && isCompactValue(after) ? (
              <CompactChange column={column} before={before} after={after} />
            ) : (
              <BlockChange column={column} before={before} after={after} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ColumnLabel({ column }: { column: string }) {
  const label = humanizeColumn(column);
  const showKey = label.toLowerCase() !== column;

  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-sm font-semibold text-gray-900">{label}</span>
      {showKey && <span className="font-mono text-xs break-all text-gray-400">{column}</span>}
    </div>
  );
}

function CompactChange({ column, before, after }: { column: string; before: unknown; after: unknown }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 py-3.5">
      <ColumnLabel column={column} />
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <ValueChip tone="before" value={before} />
        <ArrowRight size={14} className="shrink-0 text-gray-400 rtl:rotate-180" aria-hidden />
        <ValueChip tone="after" value={after} />
      </div>
    </div>
  );
}

function ValueChip({ tone, value }: { tone: Tone; value: unknown }) {
  const { translate } = useI18n();
  const isBefore = tone === "before";
  const strike = isBefore && !isEmptyPreviewValue(value) ? "line-through decoration-clay-600/50" : "";

  return (
    <span
      className={`inline-flex max-w-full min-w-0 items-center rounded-lg px-2.5 py-1 text-sm ring-1 ring-inset ${
        isBefore ? "bg-clay-50 text-clay-700 ring-clay-100" : "bg-teal-50 text-teal-700 ring-teal-100 font-semibold"
      } ${strike}`}
    >
      <span className="sr-only">{isBefore ? translate("Before", "قبل") : translate("After", "بعد")}: </span>
      <PreviewValue value={value} plain />
    </span>
  );
}

function BlockChange({ column, before, after }: { column: string; before: unknown; after: unknown }) {
  return (
    <div className="flex flex-col gap-3 px-4 py-3.5">
      <ColumnLabel column={column} />
      <div className="overflow-hidden rounded-lg border border-gray-200 text-sm">
        <DiffLine tone="before" value={before} />
        <DiffLine tone="after" value={after} />
      </div>
    </div>
  );
}

function DiffLine({ tone, value }: { tone: Tone; value: unknown }) {
  const { translate } = useI18n();
  const isBefore = tone === "before";
  const Icon = isBefore ? Minus : Plus;

  return (
    <div className={`grid grid-cols-[2rem_minmax(0,1fr)] ${isBefore ? "bg-clay-50" : "bg-teal-50"}`}>
      <div
        className={`flex items-start justify-center pt-3 ${isBefore ? "bg-clay-100 text-clay-600" : "bg-teal-100 text-teal-700"}`}
      >
        <Icon size={12} strokeWidth={2.5} aria-hidden />
        <span className="sr-only">{isBefore ? translate("Before", "قبل") : translate("After", "بعد")}</span>
      </div>
      <div className="min-w-0 px-3 py-2.5 text-gray-800">
        <PreviewValue value={value} />
      </div>
    </div>
  );
}
