"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Menu, Table } from "@mantine/core";
import { Pencil } from "lucide-react";
import ActionsMenu from "@/components/ui/actions-menu";
import LayoutBox from "@/components/ui/layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import CopyButton from "@/components/ui/copy-button";
import ProtectedLink from "@/components/ui/protected-link";
import { EmptyValue } from "@/components/ui/entity-details";
import ContractReviewPrintDocument from "@/components/documents/sales/contract-review-print-document";
import useDocumentTitle from "@/hooks/use-document-title";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import contractsApi from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { getSalesLineKind, getSalesLineKindLabel, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type { ContractItem, ContractProductUnit } from "@/types/contract";
import { isOpenLegacyContract, partitionContractItemsByKind } from "../helpers";
import ContractDetails from "./components/contract-details";

const PAGE_TITLE = { en: "Contract Review Details", ar: "تفاصيل مراجعة العقد" };

type UnitColumnKey =
  | "supplierSerialNumber"
  | "producedAt"
  | "receivedAt"
  | "deliveredAt"
  | "installedAt"
  | "warrantyStartedAt"
  | "cancelledAt";

const UNIT_COLUMNS: {
  key: UnitColumnKey;
  width: string;
  label: { en: string; ar: string };
}[] = [
  { key: "supplierSerialNumber", width: "16%", label: { en: "Supplier serial", ar: "مسلسل المورد" } },
  { key: "producedAt", width: "14%", label: { en: "Production end", ar: "انتهاء الإنتاج" } },
  { key: "receivedAt", width: "14%", label: { en: "Received", ar: "الاستلام" } },
  { key: "deliveredAt", width: "14%", label: { en: "Delivered", ar: "التسليم" } },
  { key: "installedAt", width: "14%", label: { en: "Installed", ar: "التركيب" } },
  { key: "warrantyStartedAt", width: "14%", label: { en: "Warranty start", ar: "بداية الضمان" } },
  { key: "cancelledAt", width: "12%", label: { en: "Cancelled", ar: "الإلغاء" } },
];

function unitHasValue(unit: ContractProductUnit, key: UnitColumnKey) {
  const value = unit[key];
  return typeof value === "string" ? value.trim().length > 0 : !!value;
}

function visibleUnitColumns(units: ContractProductUnit[]) {
  return UNIT_COLUMNS.filter((column) => units.some((unit) => unitHasValue(unit, column.key)));
}

function UnitDate({ value, locale }: { value: string | null; locale: Locale }) {
  if (!value) return <EmptyValue />;
  return <>{formatDateAndTime(value, locale)}</>;
}

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const href = useLocaleHref();
  const canUpdateLegacyContract = useHasPermission(PERMISSIONS.UPDATE_LEGACY_CONTRACT);
  const { id } = useParams<{ id: string }>();
  const privateRequest = usePrivateRequest();

  const {
    data: contract,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.contracts.detail(id),
    queryFn: ({ signal }) => contractsApi.get({ privateRequest, id, signal }),
    staleTime: staleTimes.contracts,
  });

  useDocumentTitle(
    contract
      ? translate(`${PAGE_TITLE.en} ${contract.code}`, `${PAGE_TITLE.ar} ${contract.code}`)
      : translate(PAGE_TITLE.en, PAGE_TITLE.ar),
    "dashboard",
  );

  return (
    <LayoutBox
      header={{
        backLink: true,
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        sideElements: (
          <div className="flex items-center gap-3">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            <ActionsMenu>
              {contract && canUpdateLegacyContract && isOpenLegacyContract(contract) && (
                <Menu.Item
                  component={Link}
                  href={href(`/sales/contracts/legacy/${contract.id}/edit`)}
                  leftSection={<Pencil size={14} />}
                >
                  {translate("Edit legacy contract review", "تعديل مراجعة العقد المرحلية")}
                </Menu.Item>
              )}
              {contract && (
                <PrintDocument
                  title={translate(
                    `${PAGE_TITLE.en} - ${contract.code} - Items`,
                    `${PAGE_TITLE.ar} - ${contract.code} - البنود`,
                  )}
                  buttonLabel={translate("Print contract review", "طباعة مراجعة العقد")}
                  buttonType="menu"
                  paperWidth={210}
                  paperHeight={297}
                  paperMarginX={12}
                  paperMarginTop={12}
                  paperMarginBottom={14}
                >
                  <ContractReviewPrintDocument contract={contract} variant="items" />
                </PrintDocument>
              )}
              {contract && (
                <PrintDocument
                  title={translate(
                    `${PAGE_TITLE.en} - ${contract.code} - Items with units`,
                    `${PAGE_TITLE.ar} - ${contract.code} - البنود مع الوحدات`,
                  )}
                  buttonLabel={translate("Print detailed with units", "طباعة تفصيلي بالوحدات")}
                  buttonType="menu"
                  paperWidth={210}
                  paperHeight={297}
                  paperMarginX={12}
                  paperMarginTop={12}
                  paperMarginBottom={14}
                >
                  <ContractReviewPrintDocument contract={contract} variant="units" />
                </PrintDocument>
              )}
            </ActionsMenu>
          </div>
        ),
      }}
    >
      {isFetching ? (
        <LoadingSection message={translate("Loading contract review...", "جاري تحميل مراجعة العقد...")} />
      ) : error ? (
        <ErrorSection
          errorTitle={translate("Error loading contract review", "خطأ في تحميل مراجعة العقد")}
          errorMessage={getErrorMessage(locale, error)}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : (
        contract && (
          <div className="flex flex-col gap-4">
            <ContractDetails contract={contract} />

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-gray-900">{translate("Items", "البنود")}</h2>
                {contract.items.length > 0 ? (
                  <span className="text-xs font-medium text-gray-500 tabular-nums">
                    {translate(`${contract.items.length} lines`, `${contract.items.length} بنود`)}
                    {" · "}
                    {contract.totalAmount == null
                      ? translate("Not priced", "غير مسعّر")
                      : `${formatMoney(contract.totalAmount)} ${translation.currency}`}
                  </span>
                ) : null}
              </div>

              {contract.items.length === 0 ? (
                <EmptySection message={translate("No items on this contract review", "لا توجد بنود في مراجعة العقد هذه")} />
              ) : (
                <ContractItemSections
                  items={contract.items}
                  locale={locale}
                  currency={translation.currency}
                  dimensionUnit={translation.productDimensionUnit}
                />
              )}
            </section>
          </div>
        )
      )}
    </LayoutBox>
  );
}

function ContractItemSections({
  items,
  locale,
  currency,
  dimensionUnit,
}: {
  items: ContractItem[];
  locale: Locale;
  currency: string;
  dimensionUnit: string;
}) {
  const { productItems, materialItems, suppliedProductItems } = partitionContractItemsByKind(items);

  return (
    <div className="flex flex-col gap-5">
      {productItems.length > 0 ? (
        <ItemKindSection title={getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale)}>
          {productItems.map((item, index) => (
            <ContractItemCard
              key={item.id}
              item={item}
              index={index}
              locale={locale}
              currency={currency}
              dimensionUnit={dimensionUnit}
            />
          ))}
        </ItemKindSection>
      ) : null}
      {suppliedProductItems.length > 0 ? (
        <ItemKindSection title={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)}>
          {suppliedProductItems.map((item, index) => (
            <ContractItemCard
              key={item.id}
              item={item}
              index={index}
              locale={locale}
              currency={currency}
              dimensionUnit={dimensionUnit}
            />
          ))}
        </ItemKindSection>
      ) : null}
      {materialItems.length > 0 ? (
        <ItemKindSection title={getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale)}>
          {materialItems.map((item, index) => (
            <ContractItemCard
              key={item.id}
              item={item}
              index={index}
              locale={locale}
              currency={currency}
              dimensionUnit={dimensionUnit}
            />
          ))}
        </ItemKindSection>
      ) : null}
    </div>
  );
}

function ItemKindSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      {children}
    </div>
  );
}

function ContractItemCard({
  item,
  index,
  locale,
  currency,
  dimensionUnit,
}: {
  item: ContractItem;
  index: number;
  locale: Locale;
  currency: string;
  dimensionUnit: string;
}) {
  const { translate } = useI18n();
  const lineTitle = item.title?.trim() || "";
  const cancelled = !!item.cancelledAt;
  const lineAmount = item.unitPrice == null ? null : item.quantity * item.unitPrice;
  const isMaterial = item.itemType === LINE_ITEM_TYPES.MATERIAL;
  const lineKind = getSalesLineKind(item.itemType, isMaterial ? item.material.materialType : null);
  const units = isMaterial ? [] : item.productUnits;
  const columns = visibleUnitColumns(units);
  const serialWidth = columns.length === 0 ? "100%" : "18%";
  const entityTitle = isMaterial ? item.material.title : item.product.title;
  const entityCode = isMaterial ? item.material.code : item.product.code;
  const entityHref = isMaterial ? `/warehouse/materials/${entityCode}` : `/products/${entityCode}`;
  const entityPermission = isMaterial ? PERMISSIONS.READ_MATERIALS : PERMISSIONS.READ_PRODUCTS;
  const quantityLabel = isMaterial ? formatQuantity(item.quantity) : String(item.quantity);

  return (
    <article
      className={[
        "overflow-hidden rounded-xl border",
        cancelled ? "border-gray-200 bg-gray-50/60" : "border-gray-200 bg-white",
      ].join(" ")}
    >
      <header
        className={[
          "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5",
          cancelled ? "border-gray-200 bg-gray-100/80" : "border-gray-200 bg-gray-50",
        ].join(" ")}
      >
        <h3
          className={[
            "flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold",
            cancelled ? "text-gray-500" : "text-gray-900",
          ].join(" ")}
        >
          <span
            className={[
              "inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-semibold tabular-nums",
              cancelled ? "bg-gray-200 text-gray-600" : "bg-haze-100 text-haze-700",
            ].join(" ")}
          >
            {index + 1}
          </span>
          <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-600">
            {getSalesLineKindLabel(lineKind, locale)}
          </span>
          <ProtectedLink permission={entityPermission} href={entityHref} className="min-w-0 leading-relaxed hover:underline">
            {entityTitle}
          </ProtectedLink>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5">
            <ProtectedLink
              permission={entityPermission}
              href={entityHref}
              className="font-mono text-xs font-medium text-gray-700 hover:underline"
            >
              {entityCode}
            </ProtectedLink>
            <CopyButton text={entityCode} />
          </span>
          {cancelled ? (
            <span className="bg-clay-100 text-clay-700 shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
              {translate("Cancelled", "ملغي")}
            </span>
          ) : null}
        </h3>
        <span
          className={[
            "shrink-0 text-sm font-semibold tabular-nums",
            cancelled ? "text-gray-400 line-through" : "text-gray-900",
          ].join(" ")}
        >
          {lineAmount == null ? translate("Not priced", "غير مسعّر") : formatMoney(lineAmount)}
        </span>
      </header>

      <div className="flex flex-col gap-3 p-4">
        {lineTitle ? <p className="text-sm leading-relaxed text-gray-600">{lineTitle}</p> : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-gray-600">
          {isMaterial ? (
            lineKind === SALES_LINE_KINDS.SUPPLIED_PRODUCT ? null : (
              <span>{getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}</span>
            )
          ) : (
            <span>{formatDimensionLabel(item.productDimension, dimensionUnit)}</span>
          )}
          <span className="tabular-nums">
            {item.unitPrice == null
              ? `${quantityLabel} · ${translate("Not priced", "غير مسعّر")}`
              : `${quantityLabel} × ${formatMoney(item.unitPrice)} ${currency}`}
          </span>
          {units.length > 0 ? (
            <span className="text-xs font-medium text-gray-500 tabular-nums">
              {translate(`${units.length} units`, `${units.length} وحدات`)}
            </span>
          ) : null}
        </div>

        {item.notes?.trim() ? <p className="text-sm whitespace-pre-wrap text-gray-700">{item.notes.trim()}</p> : null}

        {item.cancellationReason?.trim() ? (
          <p className="text-clay-700 text-xs whitespace-pre-wrap">
            {translate("Cancellation reason", "سبب الإلغاء")}: {item.cancellationReason.trim()}
          </p>
        ) : null}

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
                  <UnitRow key={unit.id} unit={unit} locale={locale} columns={columns} />
                ))}
              </Table.Tbody>
            </Table>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function UnitRow({ unit, locale, columns }: { unit: ContractProductUnit; locale: Locale; columns: typeof UNIT_COLUMNS }) {
  const cancelled = !!unit.cancelledAt;

  return (
    <Table.Tr className={cancelled ? "text-gray-400" : "text-gray-600"}>
      <Table.Td className={cancelled ? "font-mono font-semibold text-gray-400" : "font-mono font-semibold text-gray-800"}>
        {unit.serialNumber}
      </Table.Td>
      {columns.map((column) => (
        <Table.Td key={column.key} className={column.key === "supplierSerialNumber" ? "font-mono" : undefined}>
          {column.key === "supplierSerialNumber" ? (
            unit.supplierSerialNumber || <EmptyValue />
          ) : (
            <UnitDate value={unit[column.key]} locale={locale} />
          )}
        </Table.Td>
      ))}
    </Table.Tr>
  );
}
