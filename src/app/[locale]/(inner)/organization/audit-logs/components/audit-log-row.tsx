"use client";

import { Table } from "@mantine/core";
import { Eye, Filter } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { truncateUuid } from "@/lib/helpers/audit-log-filters";
import { getAuditedTableLabel } from "@/lib/constants/audit-tables";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import type { AuditLog } from "@/types/audit-log";
import CopyButton from "@/components/ui/copy-button";
import ProtectedLink from "@/components/ui/protected-link";
import AuditActionLabel from "./audit-action-label";

export type AuditLogRowGroup = {
  /** How many consecutive rows share this operation ID (1 = no merge). */
  rowSpan: number;
  /** True when this row should render the Operation cell (first of a run). */
  showOperationCell: boolean;
  /** Alternating stripe band index for this operation group (0 = white, 1 = gray). */
  stripeIndex: 0 | 1;
};

type AuditLogRowProps = {
  log: AuditLog;
  group: AuditLogRowGroup;
  onFilterByOperationId?: (operationId: string) => void;
  onFilterByOperationName?: (operationName: string) => void;
  onPreview: (logId: string) => void;
};

const COL_BORDER = "border-e border-gray-200";
const MAX_CHANGED_CHIPS = 3;

export default function AuditLogRow({
  log,
  group,
  onFilterByOperationId,
  onFilterByOperationName,
  onPreview,
}: AuditLogRowProps) {
  const { locale, translate } = useI18n();

  const stripeClass = group.stripeIndex === 1 ? "bg-gray-50" : "bg-white";
  const cellClass = `align-top ${stripeClass} ${COL_BORDER}`;

  return (
    <Table.Tr className="text-gray-600">
      <Table.Td className={cellClass} w={0}>
        <button
          type="button"
          title={translate("Preview", "معاينة")}
          aria-label={translate("Preview", "معاينة")}
          onClick={() => onPreview(log.id)}
          className="bg-haze-50 text-haze-600 hover:bg-haze-100 inline-flex cursor-pointer rounded-lg p-1.5 transition-colors"
        >
          <Eye size={14} />
        </button>
      </Table.Td>
      <Table.Td className={cellClass}>{formatDateAndTime(log.createdAt, locale)}</Table.Td>
      <Table.Td className={cellClass}>
        {log.actorName ? (
          log.actorUserId ? (
            <ProtectedLink
              permission={PERMISSIONS.READ_USERS}
              href={`/organization/users/${log.actorUserId}`}
              className="hover:underline"
            >
              {log.actorName}
            </ProtectedLink>
          ) : (
            log.actorName
          )
        ) : (
          <span className="text-gray-400">-</span>
        )}
      </Table.Td>
      <Table.Td className={cellClass}>
        <div className="flex flex-col gap-1.5">
          <AuditActionLabel action={log.action} />
          {log.action === "update" && log.changedColumns && log.changedColumns.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {log.changedColumns.slice(0, MAX_CHANGED_CHIPS).map((column) => (
                <span key={column} className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-600">
                  {column}
                </span>
              ))}
              {log.changedColumns.length > MAX_CHANGED_CHIPS && (
                <span className="text-xs text-gray-500" title={log.changedColumns.join(", ")}>
                  +{log.changedColumns.length - MAX_CHANGED_CHIPS}
                </span>
              )}
            </div>
          )}
        </div>
      </Table.Td>
      <Table.Td className={cellClass}>{getAuditedTableLabel(log.tableName, locale)}</Table.Td>
      <Table.Td className={`font-semibold text-gray-800 ${cellClass}`}>
        <div className="flex items-center gap-1.5">
          <span className="font-mono">{log.recordId}</span>
          <CopyButton text={log.recordId} />
        </div>
      </Table.Td>
      {group.showOperationCell && (
        <Table.Td rowSpan={group.rowSpan > 1 ? group.rowSpan : undefined} className={`align-top ${stripeClass}`}>
          {log.operationName || log.operationId ? (
            <div className="flex flex-col gap-1.5">
              {log.operationName ? (
                <div className="flex items-start gap-1.5">
                  <span className="font-mono text-sm break-all text-gray-800" title={log.operationName}>
                    {log.operationName}
                  </span>
                  {onFilterByOperationName && (
                    <button
                      type="button"
                      title={translate("Filter by Operation name", "تصفية حسب اسم العملية")}
                      onClick={() => onFilterByOperationName(log.operationName!)}
                      className="bg-haze-50 text-haze-600 hover:text-haze-600 shrink-0 rounded-md p-1 transition-colors"
                    >
                      <Filter size={12.5} />
                    </button>
                  )}
                </div>
              ) : null}
              {log.operationId ? (
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="font-mono" title={log.operationId}>
                    {log.operationId}
                  </span>
                  {onFilterByOperationId && (
                    <button
                      type="button"
                      title={translate("Filter by Operation ID", "تصفية حسب معرف العملية")}
                      onClick={() => onFilterByOperationId(log.operationId!)}
                      className="bg-haze-50 text-haze-600 hover:text-haze-600 rounded-md p-1 transition-colors"
                    >
                      <Filter size={12.5} />
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          ) : (
            <span className="text-gray-400">-</span>
          )}
        </Table.Td>
      )}
    </Table.Tr>
  );
}
