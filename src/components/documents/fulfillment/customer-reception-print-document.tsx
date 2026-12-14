import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { partitionReceptionItemsByKind } from "@/app/[locale]/(inner)/fulfillment/receptions/helpers";
import {
  getSalesLineKindLabel,
  SALES_LINE_KINDS,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type {
  CustomerReceptionDetailed,
  CustomerReceptionMaterialItem,
  CustomerReceptionProductItem,
} from "@/types/customer-reception";

export type CustomerReceptionPrintVariant = "items" | "units";

type CustomerReceptionPrintDocumentProps = {
  reception: CustomerReceptionDetailed;
  variant?: CustomerReceptionPrintVariant;
};

/**
 * Shared fixed widths for items-variant tables.
 * # / entity / البيان / qty align across kinds; materials insert الوحدة before notes.
 */
const ITEMS_VARIANT_COLUMN_WIDTHS = ["5%", "26%", "38%", "8%", "23%"] as const;
const ITEMS_VARIANT_WITH_UNIT_COLUMN_WIDTHS = ["5%", "26%", "38%", "8%", "8%", "15%"] as const;

type AggregatedProductLine = {
  key: string;
  title: string | null;
  product: CustomerReceptionProductItem["product"];
  productDimension: CustomerReceptionProductItem["productDimension"];
  quantity: number;
  notes: string[];
};

function lineDescription(title: string | null | undefined) {
  return title?.trim() || "-";
}

function SpaciousTextCell({ children }: { children: React.ReactNode }) {
  return <span className="block leading-relaxed break-words whitespace-pre-line">{children}</span>;
}

function aggregateProductItems(items: CustomerReceptionProductItem[]): AggregatedProductLine[] {
  const groups = new Map<string, AggregatedProductLine>();

  for (const item of items) {
    const key = item.contractItemId;
    const existing = groups.get(key);
    const note = item.notes?.trim() || "";

    if (existing) {
      existing.quantity += 1;
      if (note && !existing.notes.includes(note)) existing.notes.push(note);
      continue;
    }

    groups.set(key, {
      key,
      title: item.title,
      product: item.product,
      productDimension: item.productDimension,
      quantity: 1,
      notes: note ? [note] : [],
    });
  }

  return Array.from(groups.values());
}

function ProductEntityCell({
  product,
  productDimension,
  dimensionUnit,
  serialNumber,
}: {
  product: CustomerReceptionProductItem["product"];
  productDimension: CustomerReceptionProductItem["productDimension"];
  dimensionUnit: string;
  serialNumber?: string | null;
}) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="font-mono text-gray-600">{product.code}</span>
      <span className="leading-relaxed">{product.title}</span>
      <span className="text-gray-600">{formatDimensionLabelText(productDimension, dimensionUnit)}</span>
      {serialNumber ? <span className="font-mono text-gray-600">{serialNumber}</span> : null}
    </span>
  );
}

function ProductItemsSummaryPrintTable({
  items,
  dimensionUnit,
  translate,
}: {
  items: CustomerReceptionProductItem[];
  dimensionUnit: string;
  translate: (en: string, ar: string) => string;
}) {
  const lines = aggregateProductItems(items);

  const headers = [
    "#",
    translate("Product", "المنتج"),
    translate("Description", "البيان"),
    translate("Quantity", "الكمية"),
    translate("Notes", "الملاحظات"),
  ];

  const rows = lines.map((line, index) => [
    String(index + 1),
    <ProductEntityCell
      key="entity"
      product={line.product}
      productDimension={line.productDimension}
      dimensionUnit={dimensionUnit}
    />,
    <SpaciousTextCell key="description">{lineDescription(line.title)}</SpaciousTextCell>,
    String(line.quantity),
    <SpaciousTextCell key="notes">{line.notes.join("\n") || "-"}</SpaciousTextCell>,
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={[...ITEMS_VARIANT_COLUMN_WIDTHS]}
      noWrapIndexes={[0, 3]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={translate(
        "No product lines on this reception voucher",
        "لا توجد بنود منتجات في سند الاستلام هذا",
      )}
    />
  );
}

function ProductItemsUnitsPrintTable({
  items,
  dimensionUnit,
  translate,
}: {
  items: CustomerReceptionProductItem[];
  dimensionUnit: string;
  translate: (en: string, ar: string) => string;
}) {
  const headers = [
    "#",
    translate("Product", "المنتج"),
    translate("Description", "البيان"),
    translate("Notes", "الملاحظات"),
  ];

  const rows = items.map((item, index) => [
    String(index + 1),
    <ProductEntityCell
      key="entity"
      product={item.product}
      productDimension={item.productDimension}
      dimensionUnit={dimensionUnit}
      serialNumber={item.serialNumber}
    />,
    <SpaciousTextCell key="description">{lineDescription(item.title)}</SpaciousTextCell>,
    <SpaciousTextCell key="notes">{item.notes?.trim() || "-"}</SpaciousTextCell>,
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={["5%", "26%", "38%", "31%"]}
      noWrapIndexes={[0]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={translate(
        "No product units on this reception voucher",
        "لا توجد وحدات منتجات في سند الاستلام هذا",
      )}
    />
  );
}

function MaterialItemsPrintTable({
  items,
  locale,
  translate,
  entityHeader,
  emptyLabel,
  /** `value` shows the material unit; `placeholder` keeps the column for alignment; `omit` hides it. */
  unitColumn = "value",
}: {
  items: CustomerReceptionMaterialItem[];
  locale: Locale;
  translate: (en: string, ar: string) => string;
  entityHeader: string;
  emptyLabel: string;
  unitColumn?: "value" | "placeholder" | "omit";
}) {
  const includeUnit = unitColumn !== "omit";

  const headers = [
    "#",
    entityHeader,
    translate("Description", "البيان"),
    translate("Quantity", "الكمية"),
    ...(includeUnit ? [translate("Unit", "الوحدة")] : []),
    translate("Notes", "الملاحظات"),
  ];

  const rows = items.map((item, index) => [
    String(index + 1),
    <span key="entity" className="flex flex-col gap-0.5">
      <span className="font-mono text-gray-600">{item.material.code}</span>
      <span className="leading-relaxed">{item.material.title}</span>
    </span>,
    <SpaciousTextCell key="description">{lineDescription(item.title)}</SpaciousTextCell>,
    formatQuantity(item.quantity),
    ...(includeUnit
      ? [unitColumn === "value" ? getMaterialUnitLabel(item.unitOfMeasurementSelected, locale) : "-"]
      : []),
    <SpaciousTextCell key="notes">{item.notes?.trim() || "-"}</SpaciousTextCell>,
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={
        includeUnit ? [...ITEMS_VARIANT_WITH_UNIT_COLUMN_WIDTHS] : [...ITEMS_VARIANT_COLUMN_WIDTHS]
      }
      noWrapIndexes={includeUnit ? [0, 3, 4] : [0, 3]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={emptyLabel}
    />
  );
}

export default function CustomerReceptionPrintDocument({
  reception,
  variant = "units",
}: CustomerReceptionPrintDocumentProps) {
  const { locale, translate, translation } = useI18n();
  const dimensionUnit = translation.productDimensionUnit;
  const headerSrc =
    typeof window !== "undefined" ? `${window.location.origin}/images/document-header.png` : "/images/document-header.png";
  const companyName = translate("MOG 10th of Ramadan Company", "شركة موج العاشر من رمضان");
  const printedAt = formatDateAndTime(new Date(), locale);

  const { productItems, materialItems, suppliedProductItems } = partitionReceptionItemsByKind(reception);
  const hasAnyItems = productItems.length > 0 || materialItems.length > 0 || suppliedProductItems.length > 0;
  const kindCount =
    Number(productItems.length > 0) + Number(materialItems.length > 0) + Number(suppliedProductItems.length > 0);
  const showKindHeadings = kindCount > 1;
  const kindHeadingClassName = "text-[11px] font-semibold";
  const voucherNumber = reception.legacyNumber != null ? String(reception.legacyNumber) : null;
  const contractNumber = reception.contract.legacyNumber?.trim() || null;

  // thead repeats on each printed page.
  return (
    <table className="w-full border-collapse text-xs text-gray-900">
      <thead className="table-header-group break-inside-avoid">
        <tr>
          <td className="pb-5">
            <header className="flex flex-col gap-3 border-b border-gray-300 bg-white pb-4">
              <img src={headerSrc} alt={companyName} className="h-auto w-full object-contain" />
              <div className="flex min-w-0 flex-col gap-1 text-center">
                <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
                  {translate("Reception voucher", "سند استلام")}
                </p>
                <h1 className="font-mono text-2xl font-semibold">{voucherNumber ?? "-"}</h1>
              </div>
            </header>
          </td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="align-top">
            <div className="flex flex-col gap-5">
              <section className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3 [&>div>span:last-child]:text-[11px]">
                <PrintDetail label={translate("Customer", "العميل")} value={reception.customer.name} />
                <PrintDetail
                  label={translate("Contract review", "مراجعة العقد")}
                  value={contractNumber ?? "-"}
                  mono
                />
                <PrintDetail label={translate("Date", "التاريخ")} value={formatDate(reception.receivedAt, locale)} />
                {reception.delivery ? (
                  <PrintDetail label={translate("Delivery", "النقل والتشوين")} value={reception.delivery.code} mono />
                ) : null}
                {reception.installation ? (
                  <PrintDetail label={translate("Installation", "التركيب")} value={reception.installation.code} mono />
                ) : null}
              </section>

              {reception.notes?.trim() ? (
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-gray-500">{translate("Notes", "الملاحظات")}</span>
                  <p className="text-[11px] leading-relaxed font-medium whitespace-pre-wrap text-gray-900">
                    {reception.notes.trim()}
                  </p>
                </div>
              ) : null}

              <hr className="border-gray-300" />

              {!hasAnyItems ? (
                <p className="py-2 text-[10px] text-gray-500">
                  {translate("No items on this reception voucher", "لا توجد بنود في سند الاستلام هذا")}
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {productItems.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {showKindHeadings ? (
                        <PrintSectionHeading
                          title={getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale)}
                          titleClassName={kindHeadingClassName}
                        />
                      ) : null}
                      {variant === "items" ? (
                        <ProductItemsSummaryPrintTable
                          items={productItems}
                          dimensionUnit={dimensionUnit}
                          translate={translate}
                        />
                      ) : (
                        <ProductItemsUnitsPrintTable
                          items={productItems}
                          dimensionUnit={dimensionUnit}
                          translate={translate}
                        />
                      )}
                    </div>
                  ) : null}

                  {suppliedProductItems.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {showKindHeadings ? (
                        <PrintSectionHeading
                          title={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)}
                          titleClassName={kindHeadingClassName}
                        />
                      ) : null}
                      <MaterialItemsPrintTable
                        items={suppliedProductItems}
                        locale={locale}
                        translate={translate}
                        entityHeader={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)}
                        emptyLabel={translate("No supplied product lines", "لا توجد بنود منتجات موردة")}
                        unitColumn="omit"
                      />
                    </div>
                  ) : null}

                  {materialItems.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {showKindHeadings ? (
                        <PrintSectionHeading
                          title={getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale)}
                          titleClassName={kindHeadingClassName}
                        />
                      ) : null}
                      <MaterialItemsPrintTable
                        items={materialItems}
                        locale={locale}
                        translate={translate}
                        entityHeader={getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale)}
                        emptyLabel={translate("No materials and spare parts lines", "لا توجد بنود مواد وقطع غيار")}
                      />
                    </div>
                  ) : null}
                </div>
              )}

              <hr className="border-gray-300" />

              <section className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3 [&>div>span:last-child]:text-[11px]">
                <PrintDetail label={translate("Printing date", "تاريخ الطباعة")} value={printedAt} />
              </section>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
