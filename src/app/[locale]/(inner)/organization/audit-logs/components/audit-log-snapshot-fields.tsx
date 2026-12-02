"use client";

import { useState } from "react";
import { Button } from "@mantine/core";
import { useI18n } from "@/lib/i18n/hooks";
import type { AuditLogSnapshot } from "@/types/audit-log";
import PreviewValue, { isEmptyPreviewValue } from "./audit-log-preview-value";

type AuditLogSnapshotFieldsProps = {
  snapshot: AuditLogSnapshot | null;
  tone: "insert" | "delete";
};

/** Column / value list for insert and delete previews. Empty fields are hidden while populated ones exist. */
export default function AuditLogSnapshotFields({ snapshot, tone }: AuditLogSnapshotFieldsProps) {
  const { translate } = useI18n();
  const [showEmpty, setShowEmpty] = useState(false);

  if (!snapshot) return null;

  const entries = Object.entries(snapshot);
  if (entries.length === 0) return null;

  const populated = entries.filter(([, value]) => !isEmptyPreviewValue(value));
  const emptyCount = entries.length - populated.length;
  const hideEmpty = populated.length > 0 && !showEmpty;
  const visible = hideEmpty ? populated : entries;
  const dotClass = tone === "insert" ? "bg-teal-500" : "bg-clay-500";

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-gray-500 tabular-nums">
          {visible.length} {translate("fields", "حقول")}
        </span>
        {populated.length > 0 && emptyCount > 0 && (
          <Button variant="subtle" color="gray" size="xs" onClick={() => setShowEmpty((current) => !current)}>
            {showEmpty
              ? translate(`Hide empty (${emptyCount})`, `إخفاء الفارغ (${emptyCount})`)
              : translate(`Show empty (${emptyCount})`, `إظهار الفارغ (${emptyCount})`)}
          </Button>
        )}
      </div>

      <dl className="flex flex-col divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {visible.map(([column, value]) => (
          <div key={column} className="grid grid-cols-[minmax(0,40%)_1fr] items-start gap-3 px-3.5 py-2.5">
            <dt className="flex min-w-0 items-center gap-2 font-mono text-xs break-all text-gray-600">
              <span className={`size-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden />
              {column}
            </dt>
            <dd className="min-w-0 text-sm text-gray-900">
              <PreviewValue value={value} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
