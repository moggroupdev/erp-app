"use client";

import dayjs from "dayjs";
import { UserRound } from "lucide-react";
import { getSalesLineKindLabel, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import { isProductDraft, isSuppliedProductDraft, selectedDimension, type ItemDraft } from "../form-state";

type ReviewStepProps = {
  customerName: string;
  customerCode: string;
  legacyNumber: string;
  legacyWorkOrderNumber: string;
  createdAt: string | null;
  startedAt: string | null;
  deliveryTime: string | null;
  totalAmount: number | null;
  items: ItemDraft[];
};

export default function ReviewStep({
  customerName,
  customerCode,
  legacyNumber,
  legacyWorkOrderNumber,
  createdAt,
  startedAt,
  deliveryTime,
  totalAmount,
  items,
}: ReviewStepProps) {
  const { locale, translate, translation } = useI18n();
  const dimensionUnit = translation.productDimensionUnit;

  const productItems = items.filter(isProductDraft);
  const materialItems = items.filter((item) => item.lineKind === SALES_LINE_KINDS.MATERIAL);
  const suppliedItems = items.filter(isSuppliedProductDraft);

  const missing = translate("Not recorded", "غير مسجل");

  return (
    <section className="flex flex-col gap-4">
      <article className="rounded-xl bg-white p-4">
        <div className="flex items-start gap-3">
          <span className="bg-haze-50 text-haze-600 flex size-10 shrink-0 items-center justify-center rounded-xl">
            <UserRound size={18} strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-haze-700 text-xs font-semibold">{translate("Customer", "العميل")}</p>
            <p className="text-base font-bold text-gray-900">{customerName || missing}</p>
            {customerCode ? <p className="text-xs text-gray-500">{customerCode}</p> : null}
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-gray-100 pt-4 sm:grid-cols-3">
          <SummaryField
            label={translate("Legacy contract review number", "رقم مراجعة العقد")}
            value={legacyNumber.trim() || missing}
          />
          <SummaryField
            label={translate("Legacy work order number", "رقم أمر الشغل")}
            value={legacyWorkOrderNumber.trim() || missing}
          />
          <SummaryField
            label={translate("Contract review date", "تاريخ مراجعة العقد")}
            value={formatPickerDate(createdAt, locale) || missing}
          />
          <SummaryField
            label={translate("Work order start", "بداية أمر الشغل")}
            value={formatPickerDate(startedAt, locale) || missing}
          />
          <SummaryField
            label={translate("Delivery date", "تاريخ التسليم")}
            value={formatPickerDate(deliveryTime, locale) || missing}
          />
          <SummaryField
            label={translate("Lines", "البنود")}
            value={translate(`${items.length} lines`, `${items.length} بنود`)}
          />
        </dl>

        <div className="bg-haze-50 mt-4 flex items-end justify-between gap-3 rounded-lg px-3 py-2.5">
          <p className="text-haze-700 text-xs font-semibold">{translate("Total", "الإجمالي")}</p>
          <p className="text-haze-700 text-lg font-bold tabular-nums">
            {totalAmount == null ? translate("Not priced", "غير مسعّر") : formatMoney(totalAmount)}
          </p>
        </div>
      </article>

      {productItems.length > 0 ? (
        <ReviewGroup title={getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale)}>
          {productItems.map((item, index) => (
            <ProductReviewCard
              key={item.key}
              item={item}
              index={index}
              locale={locale}
              dimensionUnit={dimensionUnit}
              translate={translate}
            />
          ))}
        </ReviewGroup>
      ) : null}

      {suppliedItems.length > 0 ? (
        <ReviewGroup title={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)}>
          {suppliedItems.map((item, index) => (
            <MaterialReviewCard key={item.key} item={item} index={index} locale={locale} translate={translate} />
          ))}
        </ReviewGroup>
      ) : null}

      {materialItems.length > 0 ? (
        <ReviewGroup title={getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale)}>
          {materialItems.map((item, index) => (
            <MaterialReviewCard key={item.key} item={item} index={index} locale={locale} translate={translate} />
          ))}
        </ReviewGroup>
      ) : null}
    </section>
  );
}

function ReviewGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      {children}
    </div>
  );
}

function ProductReviewCard({
  item,
  index,
  locale,
  dimensionUnit,
  translate,
}: {
  item: ItemDraft;
  index: number;
  locale: Locale;
  dimensionUnit: string;
  translate: (en: string, ar: string) => string;
}) {
  const quantity = Number(item.quantity) || 0;
  const priced = item.unitPrice !== "" && Number(item.unitPrice) > 0;
  const price = priced ? Number(item.unitPrice) : null;
  const notPriced = translate("Not priced", "غير مسعّر");
  const dimension = selectedDimension(item);
  const produced = item.units.filter((unit) => unit.productionFinishedAt).length;

  return (
    <article className="rounded-xl bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-gray-900">
          {index + 1}. {item.productTitle || translate("Untitled line", "بند بدون عنوان")}
        </h3>
        <span className="text-sm text-gray-600">{price == null ? notPriced : formatMoney(quantity * price)}</span>
      </div>
      <p className="mt-1 text-sm text-gray-500">
        {getSalesLineKindLabel(item.lineKind, locale)}
        {item.productCode ? ` · ${item.productCode}` : ""}
        {dimension ? ` · ${formatDimensionLabelText(dimension, dimensionUnit)}` : ""}
        {` · ${quantity} × ${price == null ? notPriced : formatMoney(price)}`}
      </p>
      {isProductDraft(item) ? (
        <p className="mt-1 text-sm text-gray-500">
          {translate(`${item.units.length} units`, `${item.units.length} وحدات`)}
          {produced > 0
            ? ` · ${translate(`${produced} produced`, `${produced} تم إنتاجها`)}`
            : ` · ${translate("None marked produced", "لم يُحدد إنتاج")}`}
        </p>
      ) : null}
      {item.title.trim() && item.title.trim() !== item.productTitle.trim() ? (
        <p className="mt-1 text-sm text-gray-600">{item.title.trim()}</p>
      ) : null}
      {item.notes.trim() ? <p className="mt-2 text-sm text-gray-700">{item.notes.trim()}</p> : null}
    </article>
  );
}

function MaterialReviewCard({
  item,
  index,
  locale,
  translate,
}: {
  item: ItemDraft;
  index: number;
  locale: Locale;
  translate: (en: string, ar: string) => string;
}) {
  const quantity = Number(item.quantity) || 0;
  const priced = item.unitPrice !== "" && Number(item.unitPrice) > 0;
  const price = priced ? Number(item.unitPrice) : null;
  const notPriced = translate("Not priced", "غير مسعّر");
  const unitLabel =
    isSuppliedProductDraft(item) || !item.unitOfMeasurementSelected
      ? ""
      : getMaterialUnitLabel(item.unitOfMeasurementSelected, locale);

  return (
    <article className="rounded-xl bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-gray-900">
          {index + 1}. {item.materialTitle || translate("Untitled line", "بند بدون عنوان")}
        </h3>
        <span className="text-sm text-gray-600">{price == null ? notPriced : formatMoney(quantity * price)}</span>
      </div>
      <p className="mt-1 text-sm text-gray-500">
        {getSalesLineKindLabel(item.lineKind, locale)}
        {item.materialCode ? ` · ${item.materialCode}` : ""}
        {unitLabel ? ` · ${unitLabel}` : ""}
        {` · ${formatQuantity(quantity)} × ${price == null ? notPriced : formatMoney(price)}`}
      </p>
      {item.title.trim() ? <p className="mt-1 text-sm text-gray-600">{item.title.trim()}</p> : null}
      {item.notes.trim() ? <p className="mt-2 text-sm text-gray-700">{item.notes.trim()}</p> : null}
    </article>
  );
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="text-sm font-semibold text-gray-900">{value}</dd>
    </div>
  );
}

function formatPickerDate(value: string | null, locale: Locale) {
  if (!value) return "";
  const parsed = dayjs(value);
  return parsed.isValid() ? formatDate(parsed.toDate(), locale) : "";
}
