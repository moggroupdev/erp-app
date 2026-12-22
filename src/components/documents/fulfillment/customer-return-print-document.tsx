import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import {
  aggregateReturnProductItems,
  partitionReturnItemsByKind,
  receptionVoucherLabel,
} from "@/app/[locale]/(inner)/fulfillment/returns/helpers";
import { getSalesLineKindLabel, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type {
  CustomerReturnDetailed,
  CustomerReturnMaterialItem,
  CustomerReturnProductItem,
} from "@/types/customer-return";

export type CustomerReturnPrintVariant = "items" | "units";

type CustomerReturnPrintDocumentProps = {
  customerReturn: CustomerReturnDetailed;
  variant?: CustomerReturnPrintVariant;
};

const ITEMS_VARIANT_COLUMN_WIDTHS = ["5%", "22%", "46%", "8%", "19%"] as const;
const ITEMS_VARIANT_WITH_UNIT_COLUMN_WIDTHS = ["5%", "22%", "38%", "8%", "8%", "11%", "8%"] as const;

function lineDescription(title: string | null | undefined) {
  const text = title
    ?.split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
  return text || "-";
}

function uniqueLineNotes(units: CustomerReturnProductItem[]) {
  const notes: string[] = [];
  for (const unit of units) {
    const note = unit.notes?.trim() || "";
    if (note && !notes.includes(note)) notes.push(note);
  }
  return notes;
}

function SpaciousTextCell({ children }: { children: React.ReactNode }) {
  return <span className="block leading-relaxed break-words whitespace-pre-line">{children}</span>;
}

function ProductEntityCell({
  product,
  productDimension,
  dimensionUnit,
  serialNumber,
  receptionLabel,
}: {
  product: CustomerReturnProductItem["product"];
  productDimension: CustomerReturnProductItem["productDimension"];
  dimensionUnit: string;
  serialNumber?: string | null;
  receptionLabel?: string | null;
}) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="font-mono text-gray-600">{product.code}</span>
      <span className="leading-relaxed">{product.title}</span>
      <span className="text-gray-600">{formatDimensionLabelText(productDimension, dimensionUnit)}</span>
      {serialNumber ? <span className="font-mono text-gray-600">{serialNumber}</span> : null}
      {receptionLabel ? <span className="font-mono text-gray-600">{receptionLabel}</span> : null}
    </span>
  );
}

function ProductItemsSummaryPrintTable({
  items,
  dimensionUnit,
  translate,
}: {
  items: CustomerReturnProductItem[];
  dimensionUnit: string;
  translate: (en: string, ar: string) => string;
}) {
  const lines = aggregateReturnProductItems(items);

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
    String(line.units.length),
    <SpaciousTextCell key="notes">{uniqueLineNotes(line.units).join("\n") || "-"}</SpaciousTextCell>,
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={[...ITEMS_VARIANT_COLUMN_WIDTHS]}
      noWrapIndexes={[0, 3]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={translate("No product lines on this return voucher", "لا توجد بنود منتجات في سند المرتجع هذا")}
    />
  );
}

function ProductItemsUnitsPrintTable({
  items,
  dimensionUnit,
  translate,
}: {
  items: CustomerReturnProductItem[];
  dimensionUnit: string;
  translate: (en: string, ar: string) => string;
}) {
  const headers = ["#", translate("Product", "المنتج"), translate("Description", "البيان"), translate("Notes", "الملاحظات")];

  const rows = items.map((item, index) => [
    String(index + 1),
    <ProductEntityCell
      key="entity"
      product={item.product}
      productDimension={item.productDimension}
      dimensionUnit={dimensionUnit}
      serialNumber={item.serialNumber}
      receptionLabel={receptionVoucherLabel(item.reception)}
    />,
    <SpaciousTextCell key="description">{lineDescription(item.title)}</SpaciousTextCell>,
    <SpaciousTextCell key="notes">{item.notes?.trim() || "-"}</SpaciousTextCell>,
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={["5%", "22%", "46%", "27%"]}
      noWrapIndexes={[0]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={translate("No product units on this return voucher", "لا توجد وحدات منتجات في سند المرتجع هذا")}
    />
  );
}

function DepartmentSignature({ title }: { title: string }) {
  return (
    <div className="flex h-full min-w-0 flex-col items-center text-center">
      <p className="text-[9px] leading-snug font-medium text-gray-800">{title}</p>
      <div className="mt-auto w-full border-b border-dotted border-gray-500 pt-7" />
    </div>
  );
}

function ReturnSignoff({ translate }: { translate: (en: string, ar: string) => string }) {
  const departments = [
    translate("Customer delivery", "تسليم العملاء"),
    translate("Security", "الأمن"),
    translate("Quality management", "إدارة الجودة"),
    translate("Planning management", "إدارة التخطيط"),
    translate("Projects management", "إدارة المشروعات"),
    translate("Accounts", "الحسابات"),
    translate("Approved", "يعتمد،،،"),
  ];

  return (
    <section className="flex break-inside-avoid flex-col gap-8 pt-2">
      <div className="grid grid-cols-7 items-stretch gap-3">
        {departments.map((title) => (
          <DepartmentSignature key={title} title={title} />
        ))}
      </div>
      <div className="flex items-start gap-8">
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
          <p className="text-[9px] leading-relaxed font-medium text-gray-900">
            {translate("The customer returned the products listed above", "أعاد العميل المنتجات المبينة بعاليه")}
          </p>
          <p className="text-[11px] font-bold text-gray-900">{translate("Customer signature", "توقيع العميل")}</p>
          <div className="w-full border-b border-dotted border-gray-500 pt-6" />
        </div>
      </div>
    </section>
  );
}

function MaterialItemsPrintTable({
  items,
  locale,
  translate,
  entityHeader,
  emptyLabel,
  unitColumn = "value",
}: {
  items: CustomerReturnMaterialItem[];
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
    translate("Reception", "الاستلام"),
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
    ...(includeUnit ? [unitColumn === "value" ? getMaterialUnitLabel(item.unitOfMeasurementSelected, locale) : "-"] : []),
    receptionVoucherLabel(item.reception),
    <SpaciousTextCell key="notes">{item.notes?.trim() || "-"}</SpaciousTextCell>,
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={
        includeUnit ? [...ITEMS_VARIANT_WITH_UNIT_COLUMN_WIDTHS] : ["5%", "22%", "38%", "8%", "12%", "15%"]
      }
      noWrapIndexes={includeUnit ? [0, 3, 4, 5] : [0, 3, 4]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={emptyLabel}
      wrapHeaders
    />
  );
}

export default function CustomerReturnPrintDocument({
  customerReturn,
  variant = "units",
}: CustomerReturnPrintDocumentProps) {
  const { locale, translate, translation } = useI18n();
  const dimensionUnit = translation.productDimensionUnit;
  const headerSrc =
    typeof window !== "undefined" ? `${window.location.origin}/images/document-header.png` : "/images/document-header.png";
  const companyName = translate("MOG 10th of Ramadan Company", "شركة موج العاشر من رمضان");
  const printedAt = formatDateAndTime(new Date(), locale);

  const { productItems, materialItems, suppliedProductItems } = partitionReturnItemsByKind(customerReturn);
  const hasAnyItems = productItems.length > 0 || materialItems.length > 0 || suppliedProductItems.length > 0;
  const kindCount =
    Number(productItems.length > 0) + Number(materialItems.length > 0) + Number(suppliedProductItems.length > 0);
  const showKindHeadings = kindCount > 1;
  const kindHeadingClassName = "text-[11px] font-semibold";
  const contractNumber = customerReturn.contract.legacyNumber?.trim() || null;

  return (
    <table className="w-full border-collapse text-xs text-gray-900">
      <thead className="table-header-group break-inside-avoid">
        <tr>
          <td className="pb-5">
            <header className="flex flex-col gap-3 border-b border-gray-300 bg-white pb-4">
              <img src={headerSrc} alt={companyName} className="h-auto w-full object-contain" />
              <div className="flex min-w-0 flex-col gap-1 text-center">
                <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
                  {translate("Return voucher", "سند مرتجع")}
                </p>
                <h1 className="font-mono text-2xl font-semibold">{customerReturn.code}</h1>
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
                <PrintDetail label={translate("Customer", "العميل")} value={customerReturn.customer.name} />
                <PrintDetail label={translate("Contract review", "مراجعة العقد")} value={contractNumber ?? "-"} mono />
                <PrintDetail label={translate("Date", "التاريخ")} value={formatDate(customerReturn.returnedAt, locale)} />
              </section>

              {customerReturn.notes?.trim() ? (
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-gray-500">{translate("Notes", "الملاحظات")}</span>
                  <p className="text-[11px] leading-relaxed font-medium whitespace-pre-wrap text-gray-900">
                    {customerReturn.notes.trim()}
                  </p>
                </div>
              ) : null}

              <hr className="border-gray-300" />

              {!hasAnyItems ? (
                <p className="py-2 text-[10px] text-gray-500">
                  {translate("No items on this return voucher", "لا توجد بنود في سند المرتجع هذا")}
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

              <ReturnSignoff translate={translate} />

              <hr className="mt-6 border-gray-300" />

              <section className="[&>div>span]:!text-[8px]">
                <PrintDetail
                  label={translate("Printing date", "تاريخ الطباعة")}
                  value={printedAt}
                  valueClassName="!text-[8px]"
                />
              </section>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
