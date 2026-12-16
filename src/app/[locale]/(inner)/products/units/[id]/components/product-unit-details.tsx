"use client";

import type { ReactNode } from "react";
import { ActionIcon, Popover } from "@mantine/core";
import {
  Ban,
  FileText,
  Info,
  MapPin,
  Package,
  ReceiptText,
  ShieldCheck,
  StickyNote,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import CopyButton from "@/components/ui/copy-button";
import { CreatorLink, EmptyValue } from "@/components/ui/entity-details";
import ProtectedLink from "@/components/ui/protected-link";
import useLocations from "@/hooks/reference/use-locations";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getSemanticStatusColors, type SemanticStatus } from "@/lib/constants/status-colors";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductUnitDetailed } from "@/types/product-unit";
import { ProductUnitStateBadge, WarrantyStatusBadge } from "../../components/product-unit-badges";

type Tone = "haze" | "teal" | "ochre" | "clay" | "plum";

const TONE_CLASS: Record<Tone, { icon: string; label: string }> = {
  haze: { icon: "bg-haze-50 text-haze-600", label: "text-haze-700" },
  teal: { icon: "bg-teal-50 text-teal-600", label: "text-teal-700" },
  ochre: { icon: "bg-ochre-50 text-ochre-600", label: "text-ochre-700" },
  clay: { icon: "bg-clay-50 text-clay-600", label: "text-clay-700" },
  plum: { icon: "bg-plum-50 text-plum-600", label: "text-plum-700" },
};

function contractStatus(
  contract: { cancelledAt: string | null; completedAt: string | null },
  translate: (en: string, ar: string) => string,
): { label: string; semantic: SemanticStatus } {
  if (contract.cancelledAt) return { label: translate("Cancelled", "ملغي"), semantic: "danger" };
  if (contract.completedAt) return { label: translate("Completed", "مكتمل"), semantic: "success" };
  return { label: translate("Open", "مفتوح"), semantic: "warning" };
}

function MetaLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800">{children}</span>
    </div>
  );
}

function MetaItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-sm text-gray-600">
      <span className="shrink-0 text-xs text-gray-400">{label}</span>
      <div className="min-w-0 font-medium text-gray-800">{children}</div>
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

function EnteredByTip({ creator, createdAt }: { creator: { id: string; name: string }; createdAt: string }) {
  const { locale, translate } = useI18n();

  return (
    <Popover position="bottom" withArrow shadow="md" radius="md" offset={8}>
      <Popover.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          radius="xl"
          aria-label={translate("Product unit details", "تفاصيل المعدّة")}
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

export default function ProductUnitDetails({ unit }: { unit: ProductUnitDetailed }) {
  const { locale, translate, translation } = useI18n();
  const { helpers } = useLocations();

  const { contract, customer, reception, contractItem } = unit;
  const contractNumber = contract.legacyNumber?.trim() || contract.code;
  const status = contractStatus(contract, translate);
  const statusColors = getSemanticStatusColors(status.semantic);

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

  const receptionNumber = reception ? (reception.legacyNumber != null ? String(reception.legacyNumber) : reception.code) : null;
  const replacesPreviousLine = !!contractItem.previousVersionId;
  const replacedByNewerLine = contractItem.nextVersions.length > 0;

  return (
    <section className="flex flex-col gap-3">
      <header className="rounded-xl bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              unit.state === "cancelled" ? "bg-clay-50 text-clay-600" : "bg-haze-50 text-haze-600"
            }`}
          >
            <Package size={20} strokeWidth={1.75} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                {unit.product.title}
              </h2>
              <ProductUnitStateBadge state={unit.state} />
              <EnteredByTip creator={unit.createdBy} createdAt={unit.createdAt} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <MetaItem label={translate("Serial number", "الرقم التسلسلي")}>
                <span className="inline-flex items-center gap-1 font-mono">
                  {unit.serialNumber}
                  <CopyButton text={unit.serialNumber} />
                </span>
              </MetaItem>
              {unit.supplierSerialNumber ? (
                <MetaItem label={translate("Supplier serial", "مسلسل المورد")}>
                  <span className="inline-flex items-center gap-1 font-mono">
                    {unit.supplierSerialNumber}
                    <CopyButton text={unit.supplierSerialNumber} />
                  </span>
                </MetaItem>
              ) : null}
              <MetaItem label={translate("Product code", "كود المنتج")}>
                <ProtectedLink
                  permission={PERMISSIONS.READ_PRODUCTS}
                  href={`/products/${unit.product.code}`}
                  className="font-mono hover:underline"
                >
                  {unit.product.code}
                </ProtectedLink>
              </MetaItem>
              <MetaItem label={translate("Dimensions", "الأبعاد")}>
                <span className="tabular-nums">
                  {formatDimensionLabel(unit.productDimension, translation.productDimensionUnit)}
                </span>
              </MetaItem>
            </div>
          </div>
        </div>
      </header>

      {unit.cancelledAt ? (
        <article className="bg-clay-50 flex flex-col gap-2 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${TONE_CLASS.clay.icon}`}>
              <Ban size={16} strokeWidth={1.75} />
            </span>
            <span className={`text-xs font-semibold ${TONE_CLASS.clay.label}`}>
              {translate("Cancellation", "الإلغاء")}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <MetaLine label={translate("Cancelled at", "تاريخ الإلغاء")}>
              {formatDateAndTime(unit.cancelledAt, locale)}
            </MetaLine>
            {contractItem.cancellationReason ? (
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-800">
                {contractItem.cancellationReason}
              </p>
            ) : null}
          </div>
        </article>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FactCard
          icon={FileText}
          tone="haze"
          label={translate("Contract review", "مراجعة العقد")}
          value={
            <span className="inline-flex flex-wrap items-center gap-2">
              <ProtectedLink
                permission={PERMISSIONS.READ_CONTRACTS}
                href={`/sales/contracts/${contract.id}`}
                className="font-mono hover:underline"
              >
                {contractNumber}
              </ProtectedLink>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColors.surfaceClass} ${statusColors.textClass}`}
              >
                {status.label}
              </span>
            </span>
          }
          meta={
            <>
              <MetaLine label={translate("Code", "الكود")}>
                <span className="font-mono">{contract.code}</span>
              </MetaLine>
              {contract.legacyWorkOrderNumber ? (
                <MetaLine label={translate("Work order number", "رقم أمر الشغل")}>
                  <span className="font-mono">{contract.legacyWorkOrderNumber}</span>
                </MetaLine>
              ) : null}
              {contract.deliveryTime ? (
                <MetaLine label={translate("Delivery time", "موعد التسليم")}>
                  {formatDateAndTime(contract.deliveryTime, locale)}
                </MetaLine>
              ) : null}
              {contractItem.title?.trim() ? (
                <MetaLine label={translate("Line description", "بيان البند")}>{contractItem.title.trim()}</MetaLine>
              ) : null}
              <MetaLine label={translate("Line quantity", "كمية البند")}>{contractItem.quantity}</MetaLine>
              {replacesPreviousLine ? (
                <MetaLine label={translate("Line history", "سجل البند")}>
                  {translate("Replaces an earlier version of this line", "يستبدل نسخة سابقة من هذا البند")}
                </MetaLine>
              ) : null}
              {replacedByNewerLine ? (
                <MetaLine label={translate("Line history", "سجل البند")}>
                  {translate("A newer version of this line exists", "توجد نسخة أحدث من هذا البند")}
                </MetaLine>
              ) : null}
            </>
          }
        />

        <FactCard
          icon={UserRound}
          tone="plum"
          label={translate("Customer", "العميل")}
          value={
            <ProtectedLink
              permission={PERMISSIONS.READ_CUSTOMERS}
              href={`/sales/customers/${customer.id}`}
              className="hover:underline"
            >
              {customer.name}
            </ProtectedLink>
          }
          meta={
            <>
              <MetaLine label={translate("Code", "الكود")}>
                <span className="font-mono">{customer.code}</span>
              </MetaLine>
              <MetaLine label={translate("Phone", "الهاتف")}>
                {customer.phone ? <span className="font-mono">{customer.phone}</span> : <EmptyValue />}
              </MetaLine>
            </>
          }
        />

        <FactCard
          icon={MapPin}
          tone="teal"
          label={translate("Delivery address", "عنوان التسليم")}
          value={<span className="font-medium">{addressText}</span>}
        />

        <FactCard
          icon={ReceiptText}
          tone={reception ? "teal" : "ochre"}
          label={translate("Reception voucher", "سند الاستلام")}
          value={
            reception ? (
              <ProtectedLink
                permission={PERMISSIONS.READ_CUSTOMER_RECEPTIONS}
                href={`/fulfillment/receptions/${reception.id}`}
                className="font-mono hover:underline"
              >
                {receptionNumber}
              </ProtectedLink>
            ) : (
              <span className="text-base font-medium text-gray-500">
                {translate("Not received by the customer yet", "لم تُستلم من العميل بعد")}
              </span>
            )
          }
          meta={
            reception ? (
              <>
                <MetaLine label={translate("Date", "التاريخ")}>{formatDate(reception.receivedAt, locale)}</MetaLine>
                {reception.notes?.trim() ? (
                  <MetaLine label={translate("Notes", "الملاحظات")}>{reception.notes.trim()}</MetaLine>
                ) : null}
              </>
            ) : null
          }
        />

        <FactCard
          icon={ShieldCheck}
          tone="haze"
          label={translate("Warranty", "الضمان")}
          value={<WarrantyStatusBadge status={unit.warrantyStatus} warrantyEndsAt={unit.warrantyEndsAt} showDaysLeft />}
          meta={
            unit.warrantyStartedAt ? (
              <>
                <MetaLine label={translate("Start", "البداية")}>{formatDate(unit.warrantyStartedAt, locale)}</MetaLine>
                {unit.warrantyEndsAt ? (
                  <MetaLine label={translate("End", "النهاية")}>{formatDate(unit.warrantyEndsAt, locale)}</MetaLine>
                ) : null}
              </>
            ) : (
              <MetaLine label={translate("Start", "البداية")}>
                <EmptyValue />
              </MetaLine>
            )
          }
        />
      </div>

      {unit.notes?.trim() || contractItem.notes?.trim() ? (
        <article className="flex flex-col gap-2 rounded-xl bg-white p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${TONE_CLASS.ochre.icon}`}>
              <StickyNote size={16} strokeWidth={1.75} />
            </span>
            <span className={`text-xs font-semibold ${TONE_CLASS.ochre.label}`}>{translate("Notes", "الملاحظات")}</span>
          </div>
          {unit.notes?.trim() ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-800">{unit.notes.trim()}</p>
          ) : null}
          {contractItem.notes?.trim() ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-600">
              <span className="text-xs text-gray-400">{translate("Contract line:", "بند العقد:")} </span>
              {contractItem.notes.trim()}
            </p>
          ) : null}
        </article>
      ) : null}
    </section>
  );
}
