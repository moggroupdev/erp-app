"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button, Menu, Table, Tabs } from "@mantine/core";
import { ArrowLeft, Pencil } from "lucide-react";
import ActionsMenu from "@/components/ui/actions-menu";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import CopyButton from "@/components/ui/copy-button";
import ProtectedLink from "@/components/ui/protected-link";
import { EmptyValue } from "@/components/ui/entity-details";
import CustomerReturnPrintDocument from "@/components/documents/fulfillment/customer-return-print-document";
import useDocumentTitle from "@/hooks/use-document-title";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import customerReturnsApi from "@/lib/api/customer-returns";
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
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type {
  CustomerReturnDetailed,
  CustomerReturnMaterialItem,
  CustomerReturnProductItem,
} from "@/types/customer-return";
import {
  aggregateReturnProductItems,
  partitionReturnItemsByKind,
  receptionVoucherLabel,
  type AggregatedReturnProductLine,
} from "../helpers";
import ReturnDetails from "./components/return-details";

const PAGE_TITLE = { en: "Return voucher", ar: "سند ارتجاع" };

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const router = useRouter();
  const href = useLocaleHref();
  const { id } = useParams<{ id: string }>();
  const privateRequest = usePrivateRequest();
  const canUpdateReturn = useHasPermission(PERMISSIONS.UPDATE_CUSTOMER_RETURN);

  const {
    data: customerReturn,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.customerReturns.detail(id),
    queryFn: ({ signal }) => customerReturnsApi.get({ privateRequest, id, signal }),
    staleTime: staleTimes.customerReturns,
  });

  const documentTitle = customerReturn
    ? translate(`${PAGE_TITLE.en} ${customerReturn.code}`, `${PAGE_TITLE.ar} ${customerReturn.code}`)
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

          <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] font-semibold tracking-wide text-gray-500">
                {translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
              </span>
            </div>
            {customerReturn ? (
              <div className="inline-flex min-w-0 items-center gap-2">
                <h1 className="text-haze-700 m-0 font-mono text-2xl font-bold tracking-tight sm:text-3xl">
                  {customerReturn.code}
                </h1>
                <CopyButton text={customerReturn.code} />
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
            {customerReturn && canUpdateReturn && (
              <Menu.Item
                component={Link}
                href={href(`/fulfillment/returns/${customerReturn.id}/edit`)}
                leftSection={<Pencil size={14} />}
              >
                {translate("Edit return voucher", "تعديل سند الارتجاع")}
              </Menu.Item>
            )}
            {customerReturn && (
              <PrintDocument
                title={translate(
                  `${PAGE_TITLE.en} - ${customerReturn.code} - Items`,
                  `${PAGE_TITLE.ar} - ${customerReturn.code} - البنود`,
                )}
                buttonLabel={translate("Print return voucher", "طباعة سند الارتجاع")}
                buttonType="menu"
                paperWidth={210}
                paperHeight={297}
                paperMarginX={12}
                paperMarginTop={7}
                paperMarginBottom={14}
              >
                <CustomerReturnPrintDocument customerReturn={customerReturn} variant="items" />
              </PrintDocument>
            )}
            {customerReturn && (
              <PrintDocument
                title={translate(
                  `${PAGE_TITLE.en} - ${customerReturn.code} - Items with units`,
                  `${PAGE_TITLE.ar} - ${customerReturn.code} - البنود مع الوحدات`,
                )}
                buttonLabel={translate("Print detailed with units", "طباعة تفصيلي بالوحدات")}
                buttonType="menu"
                paperWidth={210}
                paperHeight={297}
                paperMarginX={12}
                paperMarginTop={7}
                paperMarginBottom={14}
              >
                <CustomerReturnPrintDocument customerReturn={customerReturn} variant="units" />
              </PrintDocument>
            )}
          </ActionsMenu>
        </div>
      </header>

      {isFetching ? (
        <LoadingSection message={translate("Loading return voucher...", "جاري تحميل سند الارتجاع...")} />
      ) : error ? (
        <ErrorSection
          errorTitle={translate("Error loading return voucher", "خطأ في تحميل سند الارتجاع")}
          errorMessage={getErrorMessage(locale, error)}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : (
        customerReturn && (
          <div className="flex flex-col gap-4">
            <ReturnDetails customerReturn={customerReturn} />

            <section className="flex flex-col gap-3">
              {customerReturn.items.length === 0 && customerReturn.materialItems.length === 0 ? (
                <EmptySection
                  message={translate("No items on this return voucher", "لا توجد بنود في سند الارتجاع هذا")}
                />
              ) : (
                <ReturnItemSections
                  customerReturn={customerReturn}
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

type ReturnKindFilter = "all" | SalesLineKind;

function ReturnItemSections({
  customerReturn,
  locale,
  dimensionUnit,
}: {
  customerReturn: CustomerReturnDetailed;
  locale: Locale;
  dimensionUnit: string;
}) {
  const { translate } = useI18n();
  const { productItems, materialItems, suppliedProductItems } = partitionReturnItemsByKind(customerReturn);
  const productLines = aggregateReturnProductItems(productItems);
  const totalCount = productLines.length + materialItems.length + suppliedProductItems.length;
  const groups = (
    [
      { kind: SALES_LINE_KINDS.PRODUCT, items: productLines },
      { kind: SALES_LINE_KINDS.SUPPLIED_PRODUCT, items: suppliedProductItems },
      { kind: SALES_LINE_KINDS.MATERIAL, items: materialItems },
    ] as const
  ).filter((group) => group.items.length > 0);
  const showKindFilter = groups.length > 1;
  const [kindFilter, setKindFilter] = useState<ReturnKindFilter>("all");
  const activeFilter: ReturnKindFilter =
    kindFilter === "all" || groups.some((group) => group.kind === kindFilter) ? kindFilter : "all";
  const visibleGroups = activeFilter === "all" ? groups : groups.filter((group) => group.kind === activeFilter);
  const showHeadings = showKindFilter && activeFilter === "all";

  return (
    <div className="flex flex-col gap-5">
      {showKindFilter ? (
        <Tabs
          value={activeFilter}
          onChange={(next) => {
            const option = [
              { value: "all" as const },
              ...groups.map((group) => ({ value: group.kind })),
            ].find((item) => item.value === next);
            if (option) setKindFilter(option.value);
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
            <Tabs.Tab value="all" rightSection={<span className="text-xs tabular-nums">{totalCount}</span>}>
              {translate("All", "الكل")}
            </Tabs.Tab>
            {groups.map((group) => (
              <Tabs.Tab
                key={group.kind}
                value={group.kind}
                rightSection={<span className="text-xs tabular-nums">{group.items.length}</span>}
              >
                {getSalesLineKindLabel(group.kind, locale)}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs>
      ) : null}
      {visibleGroups.map((group) => (
        <ItemKindSection key={group.kind} title={showHeadings ? getSalesLineKindLabel(group.kind, locale) : undefined}>
          {group.kind === SALES_LINE_KINDS.PRODUCT
            ? (group.items as AggregatedReturnProductLine[]).map((line, index) => (
                <ProductLineCard
                  key={line.key}
                  line={line}
                  index={index}
                  locale={locale}
                  dimensionUnit={dimensionUnit}
                />
              ))
            : (group.items as CustomerReturnMaterialItem[]).map((item, index) => (
                <MaterialItemCard key={item.id} item={item} index={index} locale={locale} />
              ))}
        </ItemKindSection>
      ))}
    </div>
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

type ReturnUnitColumnKey = "reception" | "supplierSerialNumber" | "notes";

const RETURN_UNIT_COLUMNS: {
  key: ReturnUnitColumnKey;
  width: string;
  label: { en: string; ar: string };
}[] = [
  { key: "reception", width: "22%", label: { en: "Reception voucher", ar: "سند الاستلام" } },
  { key: "supplierSerialNumber", width: "22%", label: { en: "Supplier serial", ar: "مسلسل المورد" } },
  { key: "notes", width: "28%", label: { en: "Notes", ar: "الملاحظات" } },
];

function unitHasValue(unit: CustomerReturnProductItem, key: ReturnUnitColumnKey) {
  if (key === "reception") return true;
  const value = unit[key];
  return typeof value === "string" ? value.trim().length > 0 : !!value;
}

function visibleReturnUnitColumns(units: CustomerReturnProductItem[]) {
  return RETURN_UNIT_COLUMNS.filter((column) => units.some((unit) => unitHasValue(unit, column.key)));
}

function ProductLineCard({
  line,
  index,
  locale,
  dimensionUnit,
}: {
  line: AggregatedReturnProductLine;
  index: number;
  locale: Locale;
  dimensionUnit: string;
}) {
  const { translate } = useI18n();
  const lineTitle = line.title?.trim() || "";
  const units = line.units;
  const columns = visibleReturnUnitColumns(units);
  const serialWidth = columns.length === 0 ? "100%" : "28%";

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
          <span className="text-xs font-medium text-gray-500">{translate("units", "وحدات")}</span>
        </div>

        {units.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <Table className="w-full table-fixed text-nowrap" verticalSpacing="xs" highlightOnHover>
              <Table.Thead>
                <Table.Tr className="bg-gray-50">
                  <Table.Th w={serialWidth}>{translate("Serial", "الرقم المسلسل")}</Table.Th>
                  {columns.map((column) => (
                    <Table.Th key={column.key} w={column.width}>
                      {translate(column.label.en, column.label.ar)}
                    </Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {units.map((unit) => (
                  <ReturnUnitRow key={unit.id} unit={unit} columns={columns} />
                ))}
              </Table.Tbody>
            </Table>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function ReturnUnitRow({
  unit,
  columns,
}: {
  unit: CustomerReturnProductItem;
  columns: typeof RETURN_UNIT_COLUMNS;
}) {
  return (
    <Table.Tr className="text-gray-600">
      <Table.Td className="font-mono font-semibold text-gray-800">{unit.serialNumber}</Table.Td>
      {columns.map((column) => (
        <Table.Td
          key={column.key}
          className={column.key === "notes" ? "whitespace-normal" : "font-mono"}
        >
          {column.key === "reception" ? (
            <ProtectedLink
              permission={PERMISSIONS.READ_CUSTOMER_RECEPTIONS}
              href={`/fulfillment/receptions/${unit.reception.id}`}
              className="hover:underline"
            >
              {receptionVoucherLabel(unit.reception)}
            </ProtectedLink>
          ) : column.key === "supplierSerialNumber" ? (
            unit.supplierSerialNumber?.trim() || <EmptyValue />
          ) : (
            unit.notes?.trim() || <EmptyValue />
          )}
        </Table.Td>
      ))}
    </Table.Tr>
  );
}

function MaterialItemCard({
  item,
  index,
  locale,
}: {
  item: CustomerReturnMaterialItem;
  index: number;
  locale: Locale;
}) {
  const { translate } = useI18n();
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
          <ProtectedLink
            permission={PERMISSIONS.READ_CUSTOMER_RECEPTIONS}
            href={`/fulfillment/receptions/${item.reception.id}`}
            className="font-mono text-xs hover:underline"
          >
            {translate("Reception", "الاستلام")} {receptionVoucherLabel(item.reception)}
          </ProtectedLink>
          <span className="text-xs text-gray-500">{formatDate(item.reception.receivedAt, locale)}</span>
        </div>

        {item.notes?.trim() ? <p className="text-sm whitespace-pre-wrap text-gray-700">{item.notes.trim()}</p> : null}
      </div>
    </article>
  );
}
