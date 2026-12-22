"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button, Menu, Table, Tabs } from "@mantine/core";
import { ArrowLeft, Pencil, ReceiptText } from "lucide-react";
import ActionsMenu from "@/components/ui/actions-menu";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import CopyButton from "@/components/ui/copy-button";
import ProtectedLink from "@/components/ui/protected-link";
import { EmptyValue } from "@/components/ui/entity-details";
import CustomerReceptionPrintDocument from "@/components/documents/fulfillment/customer-reception-print-document";
import useDocumentTitle from "@/hooks/use-document-title";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import customerReceptionsApi from "@/lib/api/customer-receptions";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getSalesLineKind,
  getSalesLineKindLabel,
  SALES_LINE_KINDS,
  type SalesLineKind,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type {
  CustomerReceptionDetailed,
  CustomerReceptionMaterialItem,
  CustomerReceptionProductItem,
} from "@/types/customer-reception";
import {
  aggregateReceptionProductItems,
  partitionReceptionItemsByKind,
  type AggregatedReceptionProductLine,
} from "../helpers";
import ReceptionDetails from "./components/reception-details";

const PAGE_TITLE = { en: "Reception voucher", ar: "سند استلام" };

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const router = useRouter();
  const href = useLocaleHref();
  const { id } = useParams<{ id: string }>();
  const privateRequest = usePrivateRequest();
  const canUpdateReception = useHasPermission(PERMISSIONS.UPDATE_CUSTOMER_RECEPTION);

  const {
    data: reception,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.customerReceptions.detail(id),
    queryFn: ({ signal }) => customerReceptionsApi.get({ privateRequest, id, signal }),
    staleTime: staleTimes.customerReceptions,
  });

  const voucherNumber = reception?.legacyNumber != null ? String(reception.legacyNumber) : null;
  const documentTitle = voucherNumber
    ? translate(`${PAGE_TITLE.en} ${voucherNumber}`, `${PAGE_TITLE.ar} ${voucherNumber}`)
    : translate(PAGE_TITLE.en, PAGE_TITLE.ar);

  useDocumentTitle(documentTitle, "dashboard");

  return (
    <div className="flex min-h-full flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-3 py-3 sm:px-5 sm:py-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            className="inline-flex! size-10! shrink-0 items-center justify-center p-0! max-sm:size-[34px]! max-sm:[&_svg]:size-4!"
            onClick={() => router.back()}
            title={translation.back}
            variant="light"
            color="dark"
            radius={20}
            p={0}
          >
            <ArrowLeft size={18} style={{ transform: `rotateY(${translate("0", "180deg")})` }} />
          </Button>

          <div className="bg-haze-50 text-haze-600 flex size-11 shrink-0 items-center justify-center rounded-xl">
            <ReceiptText size={20} strokeWidth={1.75} />
          </div>

          <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] font-semibold tracking-wide text-gray-500">
                {translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
              </span>
              <span className="hidden text-xs text-gray-400 sm:inline">
                {translate("Reception voucher number", "رقم سند الاستلام")}
              </span>
            </div>

            <span className="bg-haze-100 hidden h-8 w-px shrink-0 sm:block" aria-hidden />

            {voucherNumber ? (
              <div className="inline-flex min-w-0 items-center gap-2">
                <h1 className="text-haze-700 m-0 font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                  {voucherNumber}
                </h1>
                <CopyButton text={voucherNumber} />
              </div>
            ) : (
              <h1 className="m-0 text-lg font-semibold text-gray-900 sm:text-2xl">
                {translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
              </h1>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
          <ActionsMenu>
            {reception && canUpdateReception && (
              <Menu.Item
                component={Link}
                href={href(`/fulfillment/receptions/${reception.id}/edit`)}
                leftSection={<Pencil size={14} />}
              >
                {translate("Edit reception voucher", "تعديل سند الاستلام")}
              </Menu.Item>
            )}
            {reception && (
              <PrintDocument
                title={translate(
                  `${PAGE_TITLE.en} - ${voucherNumber ?? reception.code} - Items`,
                  `${PAGE_TITLE.ar} - ${voucherNumber ?? reception.code} - البنود`,
                )}
                buttonLabel={translate("Print reception voucher", "طباعة سند الاستلام")}
                buttonType="menu"
                paperWidth={210}
                paperHeight={297}
                paperMarginX={12}
                paperMarginTop={7}
                paperMarginBottom={14}
              >
                <CustomerReceptionPrintDocument reception={reception} variant="items" />
              </PrintDocument>
            )}
            {reception && (
              <PrintDocument
                title={translate(
                  `${PAGE_TITLE.en} - ${voucherNumber ?? reception.code} - Items with units`,
                  `${PAGE_TITLE.ar} - ${voucherNumber ?? reception.code} - البنود مع الوحدات`,
                )}
                buttonLabel={translate("Print detailed with units", "طباعة تفصيلي بالوحدات")}
                buttonType="menu"
                paperWidth={210}
                paperHeight={297}
                paperMarginX={12}
                paperMarginTop={7}
                paperMarginBottom={14}
              >
                <CustomerReceptionPrintDocument reception={reception} variant="units" />
              </PrintDocument>
            )}
          </ActionsMenu>
        </div>
      </header>

      {isFetching ? (
        <LoadingSection message={translate("Loading reception voucher...", "جاري تحميل سند الاستلام...")} />
      ) : error ? (
        <ErrorSection
          errorTitle={translate("Error loading reception voucher", "خطأ في تحميل سند الاستلام")}
          errorMessage={getErrorMessage(locale, error)}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : (
        reception && (
          <div className="flex flex-col gap-4">
            <ReceptionDetails reception={reception} />

            <section className="flex flex-col gap-3">
              {reception.items.length === 0 && reception.materialItems.length === 0 ? (
                <EmptySection
                  message={translate("No items on this reception voucher", "لا توجد بنود في سند الاستلام هذا")}
                />
              ) : (
                <ReceptionItemSections
                  reception={reception}
                  locale={locale}
                  dimensionUnit={translation.productDimensionUnit}
                />
              )}
            </section>
          </div>
        )
      )}
    </div>
  );
}

type ReceptionKindFilter = "all" | SalesLineKind;

function ReceptionItemSections({
  reception,
  locale,
  dimensionUnit,
}: {
  reception: CustomerReceptionDetailed;
  locale: Locale;
  dimensionUnit: string;
}) {
  const { translate } = useI18n();
  const { productItems, materialItems, suppliedProductItems } = partitionReceptionItemsByKind(reception);
  const productLines = aggregateReceptionProductItems(productItems);
  const totalCount = productLines.length + materialItems.length + suppliedProductItems.length;
  const groups = (
    [
      { kind: SALES_LINE_KINDS.PRODUCT, items: productLines },
      { kind: SALES_LINE_KINDS.SUPPLIED_PRODUCT, items: suppliedProductItems },
      { kind: SALES_LINE_KINDS.MATERIAL, items: materialItems },
    ] as const
  ).filter((group) => group.items.length > 0);
  const showKindFilter = groups.length > 1;
  const [kindFilter, setKindFilter] = useState<ReceptionKindFilter>("all");
  const activeFilter: ReceptionKindFilter =
    kindFilter === "all" || groups.some((group) => group.kind === kindFilter) ? kindFilter : "all";
  const visibleGroups = activeFilter === "all" ? groups : groups.filter((group) => group.kind === activeFilter);
  const showHeadings = showKindFilter && activeFilter === "all";

  return (
    <div className="flex flex-col gap-5">
      {showKindFilter ? (
        <ReceptionKindFilter
          value={activeFilter}
          onChange={setKindFilter}
          options={[
            { value: "all", label: translate("All", "الكل"), count: totalCount },
            ...groups.map((group) => ({
              value: group.kind,
              label: getSalesLineKindLabel(group.kind, locale),
              count: group.items.length,
            })),
          ]}
        />
      ) : null}
      {visibleGroups.map((group) => (
        <ItemKindSection key={group.kind} title={showHeadings ? getSalesLineKindLabel(group.kind, locale) : undefined}>
          {group.kind === SALES_LINE_KINDS.PRODUCT
            ? (group.items as AggregatedReceptionProductLine[]).map((line, index) => (
                <ProductLineCard
                  key={line.key}
                  line={line}
                  index={index}
                  locale={locale}
                  dimensionUnit={dimensionUnit}
                />
              ))
            : (group.items as CustomerReceptionMaterialItem[]).map((item, index) => (
                <MaterialItemCard key={item.id} item={item} index={index} locale={locale} />
              ))}
        </ItemKindSection>
      ))}
    </div>
  );
}

function ReceptionKindFilter({
  value,
  onChange,
  options,
}: {
  value: ReceptionKindFilter;
  onChange: (value: ReceptionKindFilter) => void;
  options: { value: ReceptionKindFilter; label: string; count: number }[];
}) {
  return (
    <Tabs
      value={value}
      onChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) onChange(option.value);
      }}
      color="haze"
      className="max-w-full min-w-0"
      styles={{
        list: {
          flexWrap: "nowrap",
          overflowX: "auto",
          overscrollBehaviorX: "contain",
        },
        tab: { flexShrink: 0 },
      }}
    >
      <Tabs.List>
        {options.map((option) => (
          <Tabs.Tab
            key={option.value}
            value={option.value}
            rightSection={<span className="text-xs tabular-nums">{option.count}</span>}
          >
            {option.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs>
  );
}

function ItemKindSection({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      {title ? <h3 className="text-sm font-semibold text-gray-800">{title}</h3> : null}
      {children}
    </div>
  );
}

type ReceptionUnitColumnKey = "supplierSerialNumber" | "notes";

const RECEPTION_UNIT_COLUMNS: {
  key: ReceptionUnitColumnKey;
  width: string;
  label: { en: string; ar: string };
}[] = [
  { key: "supplierSerialNumber", width: "28%", label: { en: "Supplier serial", ar: "مسلسل المورد" } },
  { key: "notes", width: "42%", label: { en: "Notes", ar: "الملاحظات" } },
];

function unitHasValue(unit: CustomerReceptionProductItem, key: ReceptionUnitColumnKey) {
  const value = unit[key];
  return typeof value === "string" ? value.trim().length > 0 : !!value;
}

function visibleReceptionUnitColumns(units: CustomerReceptionProductItem[]) {
  return RECEPTION_UNIT_COLUMNS.filter((column) => units.some((unit) => unitHasValue(unit, column.key)));
}

function ProductLineCard({
  line,
  index,
  locale,
  dimensionUnit,
}: {
  line: AggregatedReceptionProductLine;
  index: number;
  locale: Locale;
  dimensionUnit: string;
}) {
  const { translate } = useI18n();
  const lineTitle = line.title?.trim() || "";
  const units = line.units;
  const columns = visibleReceptionUnitColumns(units);
  const showReturned = units.some((unit) => unit.returned);
  const serialWidth = showReturned ? "22%" : columns.length === 0 ? "100%" : "30%";

  return (
    <article className="overflow-hidden rounded-xl bg-white">
      <header className="flex flex-wrap items-center gap-2 bg-gray-50 px-4 py-2.5">
        <h3 className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold text-gray-900">
          <span className="bg-haze-100 text-haze-700 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-semibold tabular-nums">
            {index + 1}
          </span>
          <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-600">
            {getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale)}
          </span>
          <ProtectedLink
            permission={PERMISSIONS.READ_PRODUCTS}
            href={`/products/${line.product.code}`}
            className="min-w-0 leading-relaxed hover:underline"
          >
            {line.product.title}
          </ProtectedLink>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5">
            <ProtectedLink
              permission={PERMISSIONS.READ_PRODUCTS}
              href={`/products/${line.product.code}`}
              className="font-mono text-xs font-medium text-gray-700 hover:underline"
            >
              {line.product.code}
            </ProtectedLink>
            <CopyButton text={line.product.code} />
          </span>
        </h3>
      </header>

      <div className="flex flex-col gap-3 p-4">
        {lineTitle ? <p className="text-sm leading-relaxed text-gray-600">{lineTitle}</p> : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-gray-600">
          <span>{formatDimensionLabel(line.productDimension, dimensionUnit)}</span>
          <span className="tabular-nums">{String(units.length)}</span>
          <span className="text-xs font-medium text-gray-500">
            {translate("units", "وحدات")}
          </span>
        </div>

        {units.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <Table className="w-full table-fixed text-nowrap" verticalSpacing="xs" highlightOnHover>
              <Table.Thead>
                <Table.Tr className="bg-gray-50">
                  <Table.Th w={serialWidth}>{translate("Serial", "الرقم المسلسل")}</Table.Th>
                  {showReturned ? <Table.Th w="16%">{translate("Status", "الحالة")}</Table.Th> : null}
                  {columns.map((column) => (
                    <Table.Th key={column.key} w={column.width}>
                      {translate(column.label.en, column.label.ar)}
                    </Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {units.map((unit) => (
                  <ReceptionUnitRow
                    key={unit.id}
                    unit={unit}
                    columns={columns}
                    showReturned={showReturned}
                  />
                ))}
              </Table.Tbody>
            </Table>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function ReceptionUnitRow({
  unit,
  columns,
  showReturned,
}: {
  unit: CustomerReceptionProductItem;
  columns: typeof RECEPTION_UNIT_COLUMNS;
  showReturned: boolean;
}) {
  const { translate } = useI18n();
  return (
    <Table.Tr className="text-gray-600">
      <Table.Td className="font-mono font-semibold text-gray-800">{unit.serialNumber}</Table.Td>
      {showReturned ? (
        <Table.Td>{unit.returned ? translate("Returned", "مرتجع") : <EmptyValue />}</Table.Td>
      ) : null}
      {columns.map((column) => (
        <Table.Td
          key={column.key}
          className={column.key === "supplierSerialNumber" ? "font-mono" : "whitespace-normal"}
        >
          {column.key === "supplierSerialNumber" ? (
            unit.supplierSerialNumber?.trim() || <EmptyValue />
          ) : (
            unit.notes?.trim() || <EmptyValue />
          )}
        </Table.Td>
      ))}
    </Table.Tr>
  );
}

function ReturnedQuantity({ quantity }: { quantity: number }) {
  const { translate } = useI18n();
  return (
    <span className="text-xs font-medium text-ochre-700">
      {translate(`Returned ${formatQuantity(quantity)}`, `مرتجع ${formatQuantity(quantity)}`)}
    </span>
  );
}

function MaterialItemCard({
  item,
  index,
  locale,
}: {
  item: CustomerReceptionMaterialItem;
  index: number;
  locale: Locale;
}) {
  const lineKind = getSalesLineKind(LINE_ITEM_TYPES.MATERIAL, item.material.materialType);
  const showUnit = lineKind !== SALES_LINE_KINDS.SUPPLIED_PRODUCT;
  const lineTitle = item.title?.trim() || "";

  return (
    <article className="overflow-hidden rounded-xl bg-white">
      <header className="flex flex-wrap items-center gap-2 bg-gray-50 px-4 py-2.5">
        <h3 className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold text-gray-900">
          <span className="bg-haze-100 text-haze-700 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-semibold tabular-nums">
            {index + 1}
          </span>
          <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-600">
            {getSalesLineKindLabel(lineKind, locale)}
          </span>
          <ProtectedLink
            permission={PERMISSIONS.READ_MATERIALS}
            href={`/warehouse/materials/${item.material.code}`}
            className="min-w-0 leading-relaxed hover:underline"
          >
            {item.material.title}
          </ProtectedLink>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5">
            <ProtectedLink
              permission={PERMISSIONS.READ_MATERIALS}
              href={`/warehouse/materials/${item.material.code}`}
              className="font-mono text-xs font-medium text-gray-700 hover:underline"
            >
              {item.material.code}
            </ProtectedLink>
            <CopyButton text={item.material.code} />
          </span>
        </h3>
      </header>

      <div className="flex flex-col gap-3 p-4">
        {lineTitle ? <p className="text-sm leading-relaxed text-gray-600">{lineTitle}</p> : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-gray-600">
          {showUnit ? <span>{getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}</span> : null}
          <span className="tabular-nums">{formatQuantity(item.quantity)}</span>
          {item.quantityReturned > 0 ? (
            <ReturnedQuantity quantity={item.quantityReturned} />
          ) : null}
        </div>

        {item.notes?.trim() ? <p className="text-sm whitespace-pre-wrap text-gray-700">{item.notes.trim()}</p> : null}
      </div>
    </article>
  );
}
