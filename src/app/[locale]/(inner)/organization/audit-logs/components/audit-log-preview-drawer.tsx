"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { Button, Drawer } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { Circle, ExternalLink, Minus, Plus, UserRound, Workflow, X, type LucideIcon } from "lucide-react";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import { localeDirections } from "@/lib/i18n/config";
import usePrivateRequest from "@/hooks/use-private-request";
import auditLogsApi from "@/lib/api/audit-logs";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { getAuditedTableLabel } from "@/lib/constants/audit-tables";
import { type AuditAction } from "@/lib/constants/enums/audit-actions";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { buildAuditLogListQuery } from "@/lib/helpers/audit-log-filters";
import { formatUserAgent } from "@/lib/helpers/parse-user-agent";
import type { AuditLogDetailed } from "@/types/audit-log";
import CopyButton from "@/components/ui/copy-button";
import ProtectedLink from "@/components/ui/protected-link";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import AuditLogPreviewDiff from "./audit-log-preview-diff";
import AuditLogSnapshotFields from "./audit-log-snapshot-fields";

type AuditLogPreviewDrawerProps = {
  logId: string | null;
  opened: boolean;
  onClose: () => void;
};

const ACTION_STYLE: Record<AuditAction, { icon: LucideIcon; bar: string; pill: string; verb: { en: string; ar: string } }> =
  {
    insert: {
      icon: Plus,
      bar: "bg-teal-500",
      pill: "bg-teal-50 text-teal-700 ring-teal-100",
      verb: { en: "Inserted", ar: "إضافة" },
    },
    update: {
      icon: Circle,
      bar: "bg-ochre-600",
      pill: "bg-ochre-50 text-ochre-700 ring-ochre-100",
      verb: { en: "Updated", ar: "تحديث" },
    },
    delete: {
      icon: Minus,
      bar: "bg-clay-500",
      pill: "bg-clay-50 text-clay-700 ring-clay-100",
      verb: { en: "Deleted", ar: "حذف" },
    },
  };

function getParentRootFlags(log: AuditLogDetailed) {
  const showParent =
    !!log.parentTableName &&
    !!log.parentRecordId &&
    (log.parentTableName !== log.tableName || log.parentRecordId !== log.recordId);

  const showRoot =
    !!log.rootTableName && !!log.rootRecordId && (log.rootTableName !== log.tableName || log.rootRecordId !== log.recordId);

  return { showParent, showRoot };
}

export default function AuditLogPreviewDrawer({ logId, opened, onClose }: AuditLogPreviewDrawerProps) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const dir = localeDirections[locale];
  const isRtl = dir === "rtl";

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

    return (
      <div className="flex flex-col gap-7 px-5 py-5">
        <ChangesSection log={log} />
        <ContextSection log={log} onNavigate={onClose} />
      </div>
    );
  };

  return (
    <Drawer.Root
      opened={opened}
      onClose={onClose}
      position={isRtl ? "left" : "right"}
      transitionProps={{ transition: isRtl ? "slide-right" : "slide-left" }}
      size="min(100vw, 42rem)"
      padding={0}
    >
      <Drawer.Overlay />
      <Drawer.Content
        dir="ltr"
        styles={{
          inner: {
            direction: "ltr",
            justifyContent: isRtl ? "flex-start" : "flex-end",
            // Scroll lock adds a physical right margin. In Arabic that shifts this fixed overlay 17px off the left edge.
            left: 0,
            right: 0,
            width: "100%",
          },
          content: {
            height: "100dvh",
            maxHeight: "100dvh",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <div dir={dir} className="flex min-h-0 w-full min-w-0 flex-1 flex-col bg-gray-50/40">
          <DrawerHeader log={log} onClose={onClose} />
          {/* LTR scrollport keeps the scrollbar on the right. An RTL scroller widens this column and the drawer clips the left padding. */}
          <div dir="ltr" className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            <div dir={dir}>{renderBody()}</div>
          </div>
          {log && <DrawerFooter log={log} onClose={onClose} />}
        </div>
      </Drawer.Content>
    </Drawer.Root>
  );
}

function DrawerHeader({ log, onClose }: { log: AuditLogDetailed | undefined; onClose: () => void }) {
  const { locale, translate } = useI18n();
  const style = log ? ACTION_STYLE[log.action] : null;
  const ActionIcon = style?.icon;

  return (
    <header className="relative shrink-0 border-b border-gray-200 bg-white px-5 pt-5 pb-4">
      <div className={`absolute inset-x-0 top-0 h-[3px] ${style?.bar ?? "bg-gray-200"}`} aria-hidden />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          {log && style && ActionIcon && (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${style.pill}`}
              >
                <ActionIcon
                  size={12}
                  strokeWidth={2.5}
                  fill={log.action === "update" ? "currentColor" : "none"}
                  aria-hidden
                />
                {translate(style.verb.en, style.verb.ar)}
              </span>
              <time dateTime={String(log.createdAt)} className="text-xs text-gray-500 tabular-nums">
                {formatDateAndTime(log.createdAt, locale)}
              </time>
            </div>
          )}

          <Drawer.Title>
            <span className="text-lg leading-snug font-semibold tracking-tight text-gray-900 sm:text-xl">
              {log ? getAuditedTableLabel(log.tableName, locale) : translate("Audit log preview", "معاينة سجل التدقيق")}
            </span>
          </Drawer.Title>

          {log && (
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="min-w-0 rounded-lg bg-gray-100 px-2 py-1 font-mono text-xs font-semibold break-all text-gray-800">
                {log.recordId}
              </span>
              <CopyButton text={log.recordId} />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={translate("Close", "إغلاق")}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800"
        >
          <X size={18} />
        </button>
      </div>

      {log && <ActorOperationStrip log={log} />}
    </header>
  );
}

function ActorOperationStrip({ log }: { log: AuditLogDetailed }) {
  const { translate } = useI18n();

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-600">
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <UserRound size={13} className="shrink-0 text-gray-400" aria-hidden />
        {log.actorName ? (
          log.actorUserId ? (
            <ProtectedLink
              permission={PERMISSIONS.READ_USERS}
              href={`/organization/users/${log.actorUserId}`}
              className="hover:text-haze-700 truncate hover:underline"
            >
              {log.actorName}
            </ProtectedLink>
          ) : (
            <span className="truncate">{log.actorName}</span>
          )
        ) : (
          <span className="text-gray-400">{translate("System", "النظام")}</span>
        )}
      </span>

      {log.operationName && (
        <span className="inline-flex max-w-full min-w-0 items-center gap-1.5">
          <Workflow size={13} className="shrink-0 text-gray-400" aria-hidden />
          <span className="truncate font-mono" title={log.operationName}>
            {log.operationName}
          </span>
        </span>
      )}
    </div>
  );
}

function ChangesSection({ log }: { log: AuditLogDetailed }) {
  const { translate } = useI18n();

  if (log.action === "update") {
    const count = log.changedColumns?.length ?? 0;

    return (
      <section className="flex flex-col gap-3">
        <SectionHeading title={translate("Changed columns", "الأعمدة المتغيرة")} count={count} />
        {count === 0 ? (
          <p className="text-sm text-gray-500">{translate("No changed columns recorded.", "لم تُسجل أعمدة متغيرة.")}</p>
        ) : (
          <AuditLogPreviewDiff log={log} />
        )}
      </section>
    );
  }

  const isInsert = log.action === "insert";

  return (
    <section className="flex flex-col gap-3">
      <SectionHeading
        title={isInsert ? translate("Inserted values", "القيم المضافة") : translate("Deleted values", "القيم المحذوفة")}
      />
      <AuditLogSnapshotFields snapshot={isInsert ? log.newRow : log.oldRow} tone={isInsert ? "insert" : "delete"} />
    </section>
  );
}

function ContextSection({ log, onNavigate }: { log: AuditLogDetailed; onNavigate: () => void }) {
  const { locale, translate } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const listBase = getLocalizedHref("/organization/audit-logs");
  const { showParent, showRoot } = getParentRootFlags(log);

  const items: { key: string; value: ReactNode }[] = [];

  if (showParent && log.parentTableName && log.parentRecordId) {
    items.push({
      key: translate("Parent document", "السجل الأب"),
      value: (
        <RecordReference
          href={`${listBase}?${buildAuditLogListQuery({
            parentTableName: log.parentTableName,
            parentRecordId: log.parentRecordId,
          })}`}
          tableName={log.parentTableName}
          recordId={log.parentRecordId}
          onNavigate={onNavigate}
        />
      ),
    });
  }

  if (showRoot && log.rootTableName && log.rootRecordId) {
    items.push({
      key: translate("Root document", "السجل الجذري"),
      value: (
        <RecordReference
          href={`${listBase}?${buildAuditLogListQuery({
            rootTableName: log.rootTableName,
            rootRecordId: log.rootRecordId,
          })}`}
          tableName={log.rootTableName}
          recordId={log.rootRecordId}
          onNavigate={onNavigate}
        />
      ),
    });
  }

  if (log.ipAddress) {
    items.push({
      key: translate("IP address", "عنوان الـ IP"),
      value: (
        <span className="inline-flex items-center gap-1.5 font-mono break-all">
          {log.ipAddress}
          <CopyButton text={log.ipAddress} />
        </span>
      ),
    });
  }

  if (log.userAgent) {
    items.push({
      key: translate("User agent", "وكيل المتصفح"),
      value: <span title={log.userAgent}>{formatUserAgent(log.userAgent, locale)}</span>,
    });
  }

  if (items.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title={translate("Context", "السياق")} />
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-xl border border-gray-200 bg-white p-4">
        {items.map((item) => (
          <div key={item.key} className="flex min-w-0 flex-col gap-1">
            <dt className="text-xs text-gray-500">{item.key}</dt>
            <dd className="min-w-0 text-sm text-gray-800">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function RecordReference({
  href,
  tableName,
  recordId,
  onNavigate,
}: {
  href: string;
  tableName: string;
  recordId: string;
  onNavigate: () => void;
}) {
  const { locale } = useI18n();

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="text-haze-700 hover:text-haze-800 inline-flex min-w-0 flex-wrap items-center gap-1 hover:underline"
    >
      <span>{getAuditedTableLabel(tableName, locale)}</span>
      <span className="text-gray-400">/</span>
      <span className="font-mono break-all">{recordId}</span>
    </Link>
  );
}

function SectionHeading({ title, count }: { title: string; count?: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {count !== undefined && (
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600 tabular-nums">
          {count}
        </span>
      )}
    </div>
  );
}

function DrawerFooter({ log, onClose }: { log: AuditLogDetailed; onClose: () => void }) {
  const { translate } = useI18n();
  const getLocalizedHref = useLocaleHref();

  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-200 bg-white px-5 py-3.5">
      <Button variant="default" onClick={onClose}>
        {translate("Close", "إغلاق")}
      </Button>
      <Button
        component={Link}
        href={getLocalizedHref(`/organization/audit-logs/${log.id}`)}
        onClick={onClose}
        color="haze"
        leftSection={<ExternalLink size={15} aria-hidden />}
      >
        {translate("Open full details", "عرض التفاصيل الكاملة")}
      </Button>
    </footer>
  );
}
