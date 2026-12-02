"use client";

import { Minus, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import type { AuditLogDetailed } from "@/types/audit-log";
import PreviewValue from "./audit-log-preview-value";

type AuditLogPreviewDiffProps = {
  log: AuditLogDetailed;
};

/** Stacked before / after cards for update previews. The full detail page keeps SnapshotDiffTable. */
export default function AuditLogPreviewDiff({ log }: AuditLogPreviewDiffProps) {
  const columns = log.changedColumns ?? [];

  if (columns.length === 0) return null;

  return (
    <ul className="flex flex-col gap-3">
      {columns.map((column) => (
        <li key={column} className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-gray-200 bg-white p-3.5">
          <span className="font-mono text-xs font-semibold break-all text-gray-800">{column}</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <DiffValueBox tone="before" value={log.oldRow?.[column]} />
            <DiffValueBox tone="after" value={log.newRow?.[column]} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DiffValueBox({ tone, value }: { tone: "before" | "after"; value: unknown }) {
  const { translate } = useI18n();
  const isBefore = tone === "before";
  const Icon = isBefore ? Minus : Plus;

  return (
    <div
      className={`flex min-w-0 flex-col gap-1.5 rounded-lg px-3 py-2.5 text-sm ring-1 ring-inset ${
        isBefore ? "bg-clay-50 ring-clay-100" : "bg-teal-50 ring-teal-100"
      }`}
    >
      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isBefore ? "text-clay-700" : "text-teal-700"}`}>
        <Icon size={12} strokeWidth={2.5} aria-hidden />
        {isBefore ? translate("Before", "قبل") : translate("After", "بعد")}
      </span>
      <div className="min-w-0 text-gray-800">
        <PreviewValue value={value} />
      </div>
    </div>
  );
}
