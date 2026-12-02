"use client";

import { DetailsTable, type DetailRow } from "@/components/ui/entity-details";
import type { AuditLogSnapshot } from "@/types/audit-log";
import SnapshotValue from "./snapshot-value";

type AuditLogSnapshotFieldsProps = {
  snapshot: AuditLogSnapshot | null;
};

/** Compact column / value list for insert and delete previews (update uses SnapshotDiffTable). */
export default function AuditLogSnapshotFields({ snapshot }: AuditLogSnapshotFieldsProps) {
  if (!snapshot) return null;

  const rows: DetailRow[] = Object.entries(snapshot).map(([column, value]) => ({
    key: column,
    value: <SnapshotValue value={value} />,
  }));

  if (rows.length === 0) return null;

  return <DetailsTable rows={rows} />;
}
