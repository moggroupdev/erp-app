"use client";

import Link from "next/link";
import { Drawer } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import { localeDirections } from "@/lib/i18n/config";
import usePrivateRequest from "@/hooks/use-private-request";
import auditLogsApi from "@/lib/api/audit-logs";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatUserAgent } from "@/lib/helpers/parse-user-agent";
import { getAuditedTableLabel } from "@/lib/constants/audit-tables";
import { DetailsTable, type DetailRow } from "@/components/ui/entity-details";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import AuditActionLabel from "./audit-action-label";
import AuditLogSnapshotFields from "./audit-log-snapshot-fields";
import SnapshotDiffTable from "./snapshot-diff-table";

type AuditLogPreviewDrawerProps = {
  logId: string | null;
  opened: boolean;
  onClose: () => void;
};

export default function AuditLogPreviewDrawer({ logId, opened, onClose }: AuditLogPreviewDrawerProps) {
  const { locale, translate } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const privateRequest = usePrivateRequest();
  const dir = localeDirections[locale];

  const {
    data: log,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.auditLogs.detail(logId ?? ""),
    queryFn: ({ signal }) => auditLogsApi.get({ privateRequest, id: logId!, signal }),
    enabled: !!logId,
    staleTime: staleTimes.auditLogs,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";

  const renderBody = () => {
    if (!logId || isFetching) {
      return <LoadingSection message={translate("Loading audit log...", "جاري تحميل سجل التدقيق...")} />;
    }

    if (errorMessage) {
      return (
        <ErrorSection
          errorTitle={translate("Error loading audit log", "خطأ في تحميل سجل التدقيق")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      );
    }

    if (!log) return null;

    const showParent =
      !!log.parentTableName &&
      !!log.parentRecordId &&
      (log.parentTableName !== log.tableName || log.parentRecordId !== log.recordId);

    const showRoot =
      !!log.rootTableName &&
      !!log.rootRecordId &&
      (log.rootTableName !== log.tableName || log.rootRecordId !== log.recordId);

    const metaRows: DetailRow[] = [
      ...(showParent
        ? [
            {
              key: translate("Parent Document", "السجل الأب"),
              value: (
                <span>
                  {getAuditedTableLabel(log.parentTableName!, locale)} / <span className="font-mono">{log.parentRecordId}</span>
                </span>
              ),
            },
          ]
        : []),
      ...(showRoot
        ? [
            {
              key: translate("Root document", "السجل الجذري"),
              value: (
                <span>
                  {getAuditedTableLabel(log.rootTableName!, locale)} / <span className="font-mono">{log.rootRecordId}</span>
                </span>
              ),
            },
          ]
        : []),
      ...(log.ipAddress
        ? [
            {
              key: translate("IP address", "عنوان الـ IP"),
              value: <span className="font-mono">{log.ipAddress}</span>,
              copyText: log.ipAddress,
            },
          ]
        : []),
      ...(log.userAgent
        ? [
            {
              key: translate("User agent", "وكيل المتصفح"),
              value: <span title={log.userAgent}>{formatUserAgent(log.userAgent, locale)}</span>,
            },
          ]
        : []),
    ];

    const changesSection = (() => {
      if (log.action === "update") return <SnapshotDiffTable log={log} />;

      if (log.action === "insert") {
        return (
          <section className="flex flex-col gap-3">
            <h4 className="text-base font-semibold text-gray-900">{translate("Inserted values", "القيم المضافة")}</h4>
            <AuditLogSnapshotFields snapshot={log.newRow} />
          </section>
        );
      }

      return (
        <section className="flex flex-col gap-3">
          <h4 className="text-base font-semibold text-gray-900">{translate("Deleted values", "القيم المحذوفة")}</h4>
          <AuditLogSnapshotFields snapshot={log.oldRow} />
        </section>
      );
    })();

    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <AuditActionLabel action={log.action} />
          <p className="text-base font-semibold text-gray-800">{getAuditedTableLabel(log.tableName, locale)}</p>
          <span className="w-fit rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-xs font-semibold break-all text-gray-800">
            {log.recordId}
          </span>
        </div>

        {metaRows.length > 0 && <DetailsTable rows={metaRows} />}

        {changesSection}

        <Link
          href={getLocalizedHref(`/organization/audit-logs/${log.id}`)}
          className="text-haze-700 hover:text-haze-800 inline-flex w-fit items-center gap-1.5 text-sm font-medium hover:underline"
        >
          <ExternalLink size={14} aria-hidden />
          {translate("Open full details", "عرض التفاصيل الكاملة")}
        </Link>
      </div>
    );
  };

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position={dir === "rtl" ? "left" : "right"}
      size="min(100vw, 36rem)"
      title={translate("Audit log preview", "معاينة سجل التدقيق")}
    >
      <div dir={dir}>{renderBody()}</div>
    </Drawer>
  );
}
