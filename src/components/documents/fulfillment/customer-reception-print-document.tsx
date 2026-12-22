import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import {
  aggregateReceptionProductItems,
  type AggregatedReceptionProductLine,
  partitionReceptionItemsByKind,
} from "@/app/[locale]/(inner)/fulfillment/receptions/helpers";
import { getSalesLineKindLabel, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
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
const ITEMS_VARIANT_COLUMN_WIDTHS = ["5%", "22%", "46%", "8%", "19%"] as const;
const ITEMS_VARIANT_WITH_UNIT_COLUMN_WIDTHS = ["5%", "22%", "46%", "8%", "8%", "11%"] as const;
const UNITS_SERIAL_COLUMN_WIDTHS = ["8%", "42%", "50%"] as const;

function lineDescription(title: string | null | undefined) {
  const text = title
    ?.split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
  return text || "-";
}

function uniqueLineNotes(units: CustomerReceptionProductItem[]) {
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
}: {
  product: CustomerReceptionProductItem["product"];
  productDimension: CustomerReceptionProductItem["productDimension"];
  dimensionUnit: string;
}) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="font-mono text-gray-600">{product.code}</span>
      <span className="leading-relaxed">{product.title}</span>
      <span className="text-gray-600">{formatDimensionLabelText(productDimension, dimensionUnit)}</span>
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
  const lines = aggregateReceptionProductItems(items);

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
      emptyLabel={translate("No product lines on this reception voucher", "لا توجد بنود منتجات في سند الاستلام هذا")}
    />
  );
}

function ProductLineUnitsPrintBlock({
  line,
  index,
  locale,
  dimensionUnit,
  translate,
  showKindBadge,
}: {
  line: AggregatedReceptionProductLine;
  index: number;
  locale: Locale;
  dimensionUnit: string;
  translate: (en: string, ar: string) => string;
  showKindBadge: boolean;
}) {
  const lineTitle = lineDescription(line.title);
  const showLineTitle = lineTitle !== "-";
  const headers = ["#", translate("Serial", "الرقم المسلسل"), translate("Notes", "الملاحظات")];
  const rows = line.units.map((unit, unitIndex) => [
    String(unitIndex + 1),
    unit.serialNumber,
    <SpaciousTextCell key="notes">{unit.notes?.trim() || "-"}</SpaciousTextCell>,
  ]);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex break-after-avoid flex-col gap-1.5">
        <PrintSectionHeading
          titleClassName="flex w-full items-center justify-between gap-2 text-[11px] font-semibold"
          title={
            <>
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span>
                  {index + 1}. {line.product.title}
                </span>
                <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-gray-700">
                  {line.product.code}
                </span>
              </span>
              {showKindBadge ? (
                <span className="shrink-0 rounded bg-gray-100 px-1 py-px text-[8px] font-semibold leading-none text-gray-600">
                  {getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale)}
                </span>
              ) : null}
            </>
          }
        />
        {showLineTitle ? <p className="text-[10px] leading-relaxed text-gray-600">{lineTitle}</p> : null}
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 [&>div>span:last-child]:text-[11px]">
          <PrintDetail
            label={translate("Dimension", "المقاس")}
            value={formatDimensionLabelText(line.productDimension, dimensionUnit)}
          />
          <PrintDetail label={translate("Quantity", "الكمية")} value={String(line.units.length)} />
        </div>
      </div>
      <PrintTable
        headers={headers}
        rows={rows}
        columnWidths={[...UNITS_SERIAL_COLUMN_WIDTHS]}
        monoColumnIndexes={[1]}
        noWrapIndexes={[0, 1]}
        tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
        emptyLabel={translate("No units on this line", "لا توجد وحدات في هذا البند")}
        wrapHeaders
      />
    </section>
  );
}

function ProductItemsUnitsPrintSections({
  items,
  locale,
  dimensionUnit,
  translate,
  showKindBadge,
}: {
  items: CustomerReceptionProductItem[];
  locale: Locale;
  dimensionUnit: string;
  translate: (en: string, ar: string) => string;
  showKindBadge: boolean;
}) {
  const lines = aggregateReceptionProductItems(items);

  if (lines.length === 0) {
    return (
      <p className="py-2 text-[10px] text-gray-500">
        {translate("No product units on this reception voucher", "لا توجد وحدات منتجات في سند الاستلام هذا")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {lines.map((line, index) => (
        <ProductLineUnitsPrintBlock
          key={line.key}
          line={line}
          index={index}
          locale={locale}
          dimensionUnit={dimensionUnit}
          translate={translate}
          showKindBadge={showKindBadge}
        />
      ))}
    </div>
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

function WriteInLine({ label }: { label: string }) {
  return (
    <div className="flex items-end gap-1.5">
      <span className="shrink-0 text-[9px] leading-none font-medium text-gray-800">{label}:</span>
      <span className="mb-px min-w-0 flex-1 border-b border-dotted border-gray-500" />
    </div>
  );
}

function ReceptionSignoff({ translate }: { translate: (en: string, ar: string) => string }) {
  const departments = [
    translate("Customer delivery", "تسليم العملاء"),
    translate("Security", "الأمن"),
    translate("Quality management", "إدارة الجودة"),
    translate("Planning management", "إدارة التخطيط"),
    translate("Projects management", "إدارة المشروعات"),
    translate("Accounts", "الحسابات"),
    translate("Approved", "يعتمد،،،"),
  ];

  const receiverFields = [
    translate("Name", "الاسم"),
    translate("ID number", "رقم البطاقة"),
    translate("Vehicle number", "رقم السيارة"),
    translate("Signature", "التوقيع"),
    translate("License number", "رقم الرخصة"),
  ];

  return (
    <section className="flex break-inside-avoid flex-col gap-8 pt-2">
      <div className="grid grid-cols-7 items-stretch gap-3">
        {departments.map((title) => (
          <DepartmentSignature key={title} title={title} />
        ))}
      </div>

      <div className="flex items-start gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="text-center leading-relaxed font-medium text-gray-900">
            <p className="text-[10px]">
              {translate("I received the products listed above for the account of", "إستلمت المنتجات المبينة بعاليه لحساب")}{" "}
              <span className="font-bold">{translate("MOG", "شركة موج")}</span>
            </p>
          </div>
          <div className="flex flex-col gap-3">
            {receiverFields.map((label) => (
              <WriteInLine key={label} label={label} />
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-6">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <p className="text-[9px] leading-relaxed font-medium text-gray-900">
              {translate(
                "I received the products above after inspection and examination",
                "استلمت المنتجات بعاليه بعد الفحص والمعاينة",
              )}
            </p>
            <p className="text-[11px] font-bold text-gray-900">{translate("Customer signature", "توقيع العميل")}</p>
            <div className="w-full border-b border-dotted border-gray-500 pt-6" />
          </div>

          <div className="flex flex-col gap-3">
            <WriteInLine label={translate("Invoice number", "رقم الفاتورة")} />
            <WriteInLine label={translate("Invoice date", "تاريخ الفاتورة")} />
          </div>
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
    ...(includeUnit ? [unitColumn === "value" ? getMaterialUnitLabel(item.unitOfMeasurementSelected, locale) : "-"] : []),
    <SpaciousTextCell key="notes">{item.notes?.trim() || "-"}</SpaciousTextCell>,
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={includeUnit ? [...ITEMS_VARIANT_WITH_UNIT_COLUMN_WIDTHS] : [...ITEMS_VARIANT_COLUMN_WIDTHS]}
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
                <PrintDetail label={translate("Contract review", "مراجعة العقد")} value={contractNumber ?? "-"} mono />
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
                        <ProductItemsUnitsPrintSections
                          items={productItems}
                          locale={locale}
                          dimensionUnit={dimensionUnit}
                          translate={translate}
                          showKindBadge={showKindHeadings}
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

              <ReceptionSignoff translate={translate} />

              <div className="mt-6 flex flex-col gap-1">
                <hr className="border-gray-300" />
                <p className="text-[8px] text-gray-700">
                  <span className="font-semibold text-gray-900">{translate("Printing date", "تاريخ الطباعة")}:</span>{" "}
                  {printedAt}
                </p>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
