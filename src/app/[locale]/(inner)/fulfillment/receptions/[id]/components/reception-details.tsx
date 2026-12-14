"use client";

import type { ReactNode } from "react";
import { ActionIcon, Popover } from "@mantine/core";
import { Info, StickyNote, Truck, UserRound, Wrench, type LucideIcon } from "lucide-react";
import CopyButton from "@/components/ui/copy-button";
import { CreatorLink, EmptyValue } from "@/components/ui/entity-details";
import ProtectedLink from "@/components/ui/protected-link";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";
import type { CustomerReceptionDetailed } from "@/types/customer-reception";

type Tone = "haze" | "ochre" | "plum";

const TONE_CLASS: Record<Tone, { icon: string; label: string }> = {
  haze: {
    icon: "bg-haze-50 text-haze-600",
    label: "text-haze-700",
  },
  ochre: {
    icon: "bg-ochre-50 text-ochre-600",
    label: "text-ochre-700",
  },
  plum: {
    icon: "bg-plum-50 text-plum-600",
    label: "text-plum-700",
  },
};

function MetaItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-sm text-gray-600">
      <span className="shrink-0 text-xs text-gray-400">{label}</span>
      <div className="min-w-0 font-medium text-gray-800">{children}</div>
    </div>
  );
}

function EnteredByTip({
  creator,
  createdAt,
}: {
  creator: { id: string; name: string };
  createdAt: string;
}) {
  const { locale, translate } = useI18n();

  return (
    <Popover position="bottom" withArrow shadow="md" radius="md" offset={8}>
      <Popover.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          radius="xl"
          aria-label={translate("Reception voucher details", "تفاصيل سند الاستلام")}
        >
          <Info size={16} />
        </ActionIcon>
      </Popover.Target>
      <Popover.Dropdown>
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-gray-500">{translate("Entered by", "أدخل بواسطة")}</span>
            <CreatorLink creator={creator} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-gray-500">{translate("Entered at", "تاريخ الادخال")}</span>
            <span className="font-medium text-gray-800">{formatDateAndTime(createdAt, locale)}</span>
          </div>
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}

function FactCard({
  icon: Icon,
  tone,
  label,
  value,
}: {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: ReactNode;
}) {
  const toneClass = TONE_CLASS[tone];

  return (
    <article className="flex h-full min-h-28 flex-col gap-2 rounded-xl bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${toneClass.icon}`}>
          <Icon size={16} strokeWidth={1.75} />
        </span>
        <span className={`text-xs font-semibold ${toneClass.label}`}>{label}</span>
      </div>
      <div className="min-w-0 text-sm leading-relaxed font-semibold text-gray-900">{value}</div>
    </article>
  );
}

export default function ReceptionDetails({ reception }: { reception: CustomerReceptionDetailed }) {
  const { locale, translate } = useI18n();
  const contractNumber = reception.contract.legacyNumber?.trim() || null;
  const hasLinkedDocs = !!reception.delivery || !!reception.installation;

  return (
    <section className="flex flex-col gap-3">
      <header className="rounded-xl bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3">
          <div className="bg-haze-50 text-haze-600 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
            <UserRound size={20} strokeWidth={1.75} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                <ProtectedLink
                  permission={PERMISSIONS.READ_CUSTOMERS}
                  href={`/sales/customers/${reception.customer.id}`}
                  className="hover:underline"
                >
                  {reception.customer.name}
                </ProtectedLink>
              </h2>
              <EnteredByTip creator={reception.createdBy} createdAt={reception.createdAt} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <MetaItem label={translate("Reception code", "كود سند الاستلام")}>
                <span className="inline-flex items-center gap-1 font-mono">
                  {reception.code}
                  <CopyButton text={reception.code} />
                </span>
              </MetaItem>
              <MetaItem label={translate("Contract review", "مراجعة العقد")}>
                {contractNumber ? (
                  <ProtectedLink
                    permission={PERMISSIONS.READ_CONTRACTS}
                    href={`/sales/contracts/${reception.contract.id}`}
                    className="font-mono hover:underline"
                  >
                    {contractNumber}
                  </ProtectedLink>
                ) : (
                  <EmptyValue />
                )}
              </MetaItem>
              <MetaItem label={translate("Date", "التاريخ")}>{formatDate(reception.receivedAt, locale)}</MetaItem>
            </div>
          </div>
        </div>
      </header>

      {hasLinkedDocs ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {reception.delivery ? (
            <FactCard
              icon={Truck}
              tone="haze"
              label={translate("Delivery", "النقل والتشوين")}
              value={<span className="font-mono">{reception.delivery.code}</span>}
            />
          ) : null}
          {reception.installation ? (
            <FactCard
              icon={Wrench}
              tone="plum"
              label={translate("Installation", "التركيب")}
              value={<span className="font-mono">{reception.installation.code}</span>}
            />
          ) : null}
        </div>
      ) : null}

      {reception.notes?.trim() ? (
        <article className="flex flex-col gap-2 rounded-xl bg-white p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${TONE_CLASS.ochre.icon}`}>
              <StickyNote size={16} strokeWidth={1.75} />
            </span>
            <span className={`text-xs font-semibold ${TONE_CLASS.ochre.label}`}>
              {translate("Notes", "الملاحظات")}
            </span>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-800">{reception.notes.trim()}</p>
        </article>
      ) : null}
    </section>
  );
}
