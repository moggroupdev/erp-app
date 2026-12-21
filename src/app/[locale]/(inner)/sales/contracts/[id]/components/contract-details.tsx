"use client";

import type { ReactNode } from "react";
import { ActionIcon, Popover } from "@mantine/core";
import {
  Ban,
  Banknote,
  CalendarClock,
  Eye,
  FileCheck,
  Info,
  MapPin,
  MessageSquare,
  ScrollText,
  StickyNote,
  type LucideIcon,
} from "lucide-react";
import CopyButton from "@/components/ui/copy-button";
import { CreatorLink } from "@/components/ui/entity-details";
import ProtectedLink from "@/components/ui/protected-link";
import useLocations from "@/hooks/reference/use-locations";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getSemanticStatusColors, type SemanticStatus } from "@/lib/constants/status-colors";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { useI18n } from "@/lib/i18n/hooks";
import type { ContractDetailed } from "@/types/contract";
import { getContractKindQuantityTotals } from "../../helpers";

type Tone = "haze" | "teal" | "ochre" | "clay" | "plum";

const TONE_CLASS: Record<Tone, { icon: string; label: string }> = {
  haze: {
    icon: "bg-haze-50 text-haze-600",
    label: "text-haze-700",
  },
  teal: {
    icon: "bg-teal-50 text-teal-600",
    label: "text-teal-700",
  },
  ochre: {
    icon: "bg-ochre-50 text-ochre-600",
    label: "text-ochre-700",
  },
  clay: {
    icon: "bg-clay-50 text-clay-600",
    label: "text-clay-700",
  },
  plum: {
    icon: "bg-plum-50 text-plum-600",
    label: "text-plum-700",
  },
};

function contractStatus(
  contract: { cancelledAt: string | null; completedAt: string | null },
  translate: (en: string, ar: string) => string,
): { label: string; semantic: SemanticStatus } {
  if (contract.cancelledAt) return { label: translate("Cancelled", "ملغي"), semantic: "danger" };
  if (contract.completedAt) return { label: translate("Completed", "مكتمل"), semantic: "success" };
  return { label: translate("Open", "مفتوح"), semantic: "warning" };
}

function inquiryStatusLabel(status: string, translate: (en: string, ar: string) => string) {
  switch (status) {
    case "pending":
      return translate("Pending", "قيد الانتظار");
    case "preview_scheduled":
      return translate("Preview scheduled", "المعاينة مجدولة");
    case "preview_done":
      return translate("Preview done", "المعاينة تمت");
    case "offer_sent":
      return translate("Offer sent", "العرض أُرسل");
    case "offer_accepted":
      return translate("Offer accepted", "العرض مقبول");
    case "offer_rejected":
      return translate("Offer rejected", "العرض مرفوض");
    case "cancelled":
      return translate("Cancelled", "ملغي");
    default:
      return status;
  }
}

function inquiryTone(status: string): Tone {
  switch (status) {
    case "offer_accepted":
      return "teal";
    case "offer_rejected":
    case "cancelled":
      return "clay";
    case "pending":
      return "ochre";
    default:
      return "haze";
  }
}

function offerStatusLabel(status: string, translate: (en: string, ar: string) => string) {
  switch (status) {
    case "draft":
      return translate("Draft", "مسودة");
    case "sent":
      return translate("Sent", "مُرسل");
    case "accepted":
      return translate("Accepted", "مقبول");
    case "rejected":
      return translate("Rejected", "مرفوض");
    case "cancelled":
      return translate("Cancelled", "ملغي");
    default:
      return status;
  }
}

function offerTone(status: string): Tone {
  switch (status) {
    case "accepted":
      return "teal";
    case "rejected":
    case "cancelled":
      return "clay";
    case "draft":
      return "ochre";
    default:
      return "haze";
  }
}

function MetaItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-sm text-gray-600">
      <span className="shrink-0 text-xs text-gray-400">{label}</span>
      <div className="min-w-0 font-medium text-gray-800">{children}</div>
    </div>
  );
}

function EnteredByTip({ creator }: { creator: { id: string; name: string } }) {
  const { translate } = useI18n();
  const label = translate("Entered by", "أدخل بواسطة");

  return (
    <Popover position="bottom" withArrow shadow="md" radius="md" offset={8}>
      <Popover.Target>
        <ActionIcon variant="subtle" color="gray" radius="xl" aria-label={label}>
          <Info size={16} />
        </ActionIcon>
      </Popover.Target>
      <Popover.Dropdown>
        <div className="flex items-center gap-1.5 text-sm">
          <span className="text-xs text-gray-500">{label}</span>
          <CreatorLink creator={creator} />
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}

function MetaLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800">{children}</span>
    </div>
  );
}

function FactCard({
  icon: Icon,
  tone,
  label,
  value,
  meta,
}: {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: ReactNode;
  meta?: ReactNode;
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
      {meta ? <div className="mt-auto flex flex-col gap-1 pt-1">{meta}</div> : null}
    </article>
  );
}

export default function ContractDetails({ contract }: { contract: ContractDetailed }) {
  const { locale, translate, translation } = useI18n();
  const { helpers } = useLocations();

  const address = contract.deliveryAddress;
  const country = address ? helpers.getCountryById(address.countryId) : null;
  const governorate = address?.cityId ? helpers.getGovernorateOfCity(address.cityId) : null;
  const city = address?.cityId ? helpers.getCityById(address.cityId) : null;
  const locationText = [
    country ? translate(country.nameEn, country.nameAr) : null,
    governorate ? translate(governorate.nameEn, governorate.nameAr) : null,
    city ? translate(city.nameEn, city.nameAr) : null,
  ]
    .filter(Boolean)
    .join(", ");

  const addressText = address
    ? [address.addressLine, locationText].filter(Boolean).join(", ") || translate("Address on file", "عنوان مسجل")
    : contract.legacyNumber
      ? translate("Not recorded", "غير مسجل")
      : translate("Factory", "المصنع");

  const status = contractStatus(contract, translate);
  const statusColors = getSemanticStatusColors(status.semantic);
  const cancelled = !!contract.cancelledAt;
  const hasPipeline = !!(contract.inquiry || contract.preview || contract.offer);
  const quantityTotals = getContractKindQuantityTotals(contract.items, contract.cancelledAt, locale);

  return (
    <section className="flex flex-col gap-3">
      <header className="rounded-xl bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              cancelled ? "bg-clay-50 text-clay-600" : "bg-haze-50 text-haze-600"
            }`}
          >
            <ScrollText size={20} strokeWidth={1.75} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                <ProtectedLink
                  permission={PERMISSIONS.READ_CUSTOMERS}
                  href={`/sales/customers/${contract.customer.id}`}
                  className="hover:underline"
                >
                  {contract.customer.name}
                </ProtectedLink>
              </h2>
              {contract.cancelledAt || contract.completedAt ? (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColors.surfaceClass} ${statusColors.textClass}`}
                >
                  {status.label}
                </span>
              ) : null}
              <EnteredByTip creator={contract.createdBy} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <MetaItem label={translate("Contract review code", "كود مراجعة العقد")}>
                <span className="inline-flex items-center gap-1 font-mono">
                  {contract.code}
                  <CopyButton text={contract.code} />
                </span>
              </MetaItem>
              {contract.legacyNumber ? (
                <MetaItem label={translate("Legacy number", "رقم مراجعة العقد")}>
                  <span className="inline-flex items-center gap-1 font-mono">
                    {contract.legacyNumber}
                    <CopyButton text={contract.legacyNumber} />
                  </span>
                </MetaItem>
              ) : null}
              {contract.legacyWorkOrderNumber ? (
                <MetaItem label={translate("Work order number", "رقم أمر الشغل")}>
                  <span className="inline-flex items-center gap-1 font-mono">
                    {contract.legacyWorkOrderNumber}
                    <CopyButton text={contract.legacyWorkOrderNumber} />
                  </span>
                </MetaItem>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {cancelled ? (
        <article className="overflow-hidden rounded-xl border border-clay-100 bg-clay-50">
          <div className="flex flex-col gap-2.5 p-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-clay-600 ring-1 ring-clay-100 ring-inset">
                <Ban size={16} strokeWidth={1.75} />
              </span>
              <span className="text-sm font-semibold text-clay-700">{translate("Cancellation", "الإلغاء")}</span>
            </div>
            <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:gap-x-6">
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-sm">
                <span className="text-xs font-medium text-clay-700">{translate("Cancelled at", "تاريخ الإلغاء")}</span>
                <span className="font-medium text-clay-700 tabular-nums">
                  {formatDateAndTime(contract.cancelledAt!, locale)}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-sm">
                <span className="text-xs font-medium text-clay-700">{translate("Cancelled by", "ألغاه")}</span>
                <CreatorLink creator={contract.cancelledByUser} />
              </div>
            </div>
            {contract.cancellationReason ? (
              <p className="rounded-lg bg-white px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap text-gray-800 ring-1 ring-clay-100 ring-inset">
                {contract.cancellationReason}
              </p>
            ) : null}
          </div>
        </article>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FactCard
          icon={Banknote}
          tone="haze"
          label={translate("Total", "الإجمالي")}
          value={
            contract.totalAmount == null ? (
              <span className="text-base text-gray-500">{translate("Not priced", "غير مسعّر")}</span>
            ) : (
              <span className="text-xl font-bold tracking-tight tabular-nums">
                {formatMoney(contract.totalAmount, translation.currency)}
              </span>
            )
          }
          meta={
            <>
              <MetaLine label={translate("Number of lines", "عدد البنود")}>{contract.items.length}</MetaLine>
              {quantityTotals.map((total) => (
                <MetaLine key={total.kind} label={total.label}>
                  <span className="tabular-nums">{total.quantityLabel}</span>
                </MetaLine>
              ))}
              {contract.discountPct != null ? (
                <MetaLine label={translate("Discount", "الخصم")}>{`${contract.discountPct}%`}</MetaLine>
              ) : null}
            </>
          }
        />

        <FactCard
          icon={MapPin}
          tone="teal"
          label={translate("Delivery address", "عنوان التسليم")}
          value={<span className="font-medium">{addressText}</span>}
          meta={
            contract.deliveryTime ? (
              <MetaLine label={translate("Delivery time", "موعد التسليم")}>
                {formatDateAndTime(contract.deliveryTime, locale)}
              </MetaLine>
            ) : null
          }
        />

        <FactCard
          icon={CalendarClock}
          tone="ochre"
          label={translate("Contract review date", "تاريخ مراجعة العقد")}
          value={
            <span className="text-base font-semibold tabular-nums">{formatDateAndTime(contract.createdAt, locale)}</span>
          }
          meta={
            contract.startedAt || contract.completedAt ? (
              <>
                {contract.startedAt ? (
                  <MetaLine label={translate("Work order start", "بداية أمر الشغل")}>
                    {formatDateAndTime(contract.startedAt, locale)}
                  </MetaLine>
                ) : null}
                {contract.completedAt ? (
                  <MetaLine label={translate("Completed at", "تاريخ الإكمال")}>
                    {formatDateAndTime(contract.completedAt, locale)}
                  </MetaLine>
                ) : null}
              </>
            ) : null
          }
        />
      </div>

      {hasPipeline ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {contract.inquiry ? (
            <FactCard
              icon={MessageSquare}
              tone={inquiryTone(contract.inquiry.status)}
              label={translate("Inquiry", "الاستفسار")}
              value={inquiryStatusLabel(contract.inquiry.status, translate)}
            />
          ) : null}
          {contract.preview ? (
            <FactCard
              icon={Eye}
              tone="haze"
              label={translate("Preview", "المعاينة")}
              value={<span className="tabular-nums">{formatDateAndTime(contract.preview.scheduledAt, locale)}</span>}
            />
          ) : null}
          {contract.offer ? (
            <FactCard
              icon={FileCheck}
              tone={offerTone(contract.offer.status)}
              label={translate("Offer", "العرض")}
              value={offerStatusLabel(contract.offer.status, translate)}
            />
          ) : null}
        </div>
      ) : null}

      {contract.notes ? (
        <article className="rounded-xl bg-white p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-haze-50 text-haze-600 flex size-8 shrink-0 items-center justify-center rounded-lg">
              <StickyNote size={16} strokeWidth={1.75} />
            </span>
            <span className="text-haze-700 text-xs font-semibold">{translate("Notes", "الملاحظات")}</span>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-700">{contract.notes}</p>
        </article>
      ) : null}
    </section>
  );
}
