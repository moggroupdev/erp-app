import Image from "next/image";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { partitionReceptionItemsByKind } from "@/app/[locale]/(inner)/fulfillment/receptions/helpers";
import {
  getSalesLineKindLabel,
  SALES_LINE_KINDS,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type {
  CustomerReceptionDetailed,
  CustomerReceptionMaterialItem,
  CustomerReceptionProductItem,
} from "@/types/customer-reception";

type CustomerReceptionPrintDocumentProps = {
  reception: CustomerReceptionDetailed;
};

function PrintOrgHeader() {
  const { translate } = useI18n();

  return (
    <div className="flex flex-col gap-0.5 font-semibold">
      <p className="text-xs text-gray-800">{translate("MOG Companies Group", "مجموعة شركات مـــوج")}</p>
      <p className="text-xs text-gray-800">{translate("MOG 10th of Ramadan", "موج العاشر من رمضان")}</p>
      <p className="text-xs text-gray-800">{translate("Sales Department", "إدارة المبيعــــــــــــــــــــات")}</p>
    </div>
  );
}

function ProductItemsPrintTable({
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
    translate("Serial", "الرقم المسلسل"),
    translate("Product", "المنتج"),
    translate("Code", "الكود"),
    translate("Dimension", "المقاس"),
    translate("Contract review", "مراجعة العقد"),
    translate("Notes", "الملاحظات"),
  ];

  const rows = items.map((item, index) => [
    String(index + 1),
    item.serialNumber,
    item.product.title,
    item.product.code,
    formatDimensionLabelText(item.productDimension, dimensionUnit),
    item.contract.code,
    item.notes?.trim() || "-",
  ]);

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={["6%", "16%", "22%", "12%", "14%", "12%", "18%"]}
      monoColumnIndexes={[1, 3, 5]}
      noWrapIndexes={[0, 1, 3, 5]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={translate("No product units on this reception", "لا توجد وحدات منتجات في هذا الاستلام")}
    />
  );
}

function MaterialItemsPrintTable({
  items,
  locale,
  translate,
  entityHeader,
  emptyLabel,
  showUnit = true,
}: {
  items: CustomerReceptionMaterialItem[];
  locale: Locale;
  translate: (en: string, ar: string) => string;
  entityHeader: string;
  emptyLabel: string;
  showUnit?: boolean;
}) {
  const headers = [
    "#",
    entityHeader,
    translate("Code", "الكود"),
    translate("Quantity", "الكمية"),
    ...(showUnit ? [translate("Unit", "الوحدة")] : []),
    translate("Contract review", "مراجعة العقد"),
    translate("Notes", "الملاحظات"),
  ];

  const rows = items.map((item, index) => [
    String(index + 1),
    item.material.title,
    item.material.code,
    formatQuantity(item.quantity),
    ...(showUnit ? [getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)] : []),
    item.contract.code,
    item.notes?.trim() || "-",
  ]);

  const columnWidths = showUnit
    ? ["6%", "22%", "14%", "12%", "12%", "14%", "20%"]
    : ["6%", "26%", "14%", "12%", "16%", "26%"];

  return (
    <PrintTable
      headers={headers}
      rows={rows}
      columnWidths={columnWidths}
      monoColumnIndexes={showUnit ? [2, 5] : [2, 4]}
      noWrapIndexes={showUnit ? [0, 2, 3, 4, 5] : [0, 2, 3, 4]}
      tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
      emptyLabel={emptyLabel}
    />
  );
}

export default function CustomerReceptionPrintDocument({ reception }: CustomerReceptionPrintDocumentProps) {
  const { locale, translate, translation } = useI18n();
  const dimensionUnit = translation.productDimensionUnit;
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  const { productItems, materialItems, suppliedProductItems } = partitionReceptionItemsByKind(reception);
  const hasAnyItems = productItems.length > 0 || materialItems.length > 0 || suppliedProductItems.length > 0;
  const showProductHeading = suppliedProductItems.length > 0 || materialItems.length > 0;

  return (
    <div className="flex flex-col gap-5 text-xs text-gray-900">
      <header className="relative flex items-center justify-between gap-4 border-b border-gray-300 pb-2">
        <PrintOrgHeader />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-1 text-center">
            <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
              {translate("Customer Reception", "تسليم عميل")}
            </p>
            <h1 className="font-mono text-2xl font-semibold">{reception.code}</h1>
          </div>
        </div>
        <Image
          src={logoSrc}
          alt=""
          width={100}
          height={100}
          className="h-24 w-24 shrink-0 rounded object-contain"
          unoptimized
        />
      </header>

      <section className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3 [&>div>span:last-child]:text-[11px]">
        <PrintDetail label={translate("Customer", "العميل")} value={reception.customer.name} />
        <PrintDetail
          label={translate("Received at (warranty start)", "تاريخ الاستلام (بداية الضمان)")}
          value={formatDateAndTime(reception.receivedAt, locale)}
        />
        {reception.delivery ? (
          <PrintDetail label={translate("Delivery", "النقل والتشوين")} value={reception.delivery.code} mono />
        ) : null}
        {reception.installation ? (
          <PrintDetail label={translate("Installation", "التركيب")} value={reception.installation.code} mono />
        ) : null}
        <PrintDetail
          label={translate("Created at", "تاريخ الإنشاء")}
          value={formatDateAndTime(reception.createdAt, locale)}
        />
        {reception.notes?.trim() ? (
          <PrintDetail label={translate("Notes", "الملاحظات")} value={reception.notes.trim()} />
        ) : null}
      </section>

      <hr className="border-gray-300" />

      {!hasAnyItems ? (
        <p className="py-2 text-[10px] text-gray-500">
          {translate("No items on this reception", "لا توجد بنود في هذا الاستلام")}
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          {productItems.length > 0 ? (
            <div className="flex flex-col gap-2">
              {showProductHeading ? (
                <PrintSectionHeading title={getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale)} />
              ) : null}
              <ProductItemsPrintTable items={productItems} dimensionUnit={dimensionUnit} translate={translate} />
            </div>
          ) : null}

          {suppliedProductItems.length > 0 ? (
            <div className="flex flex-col gap-2">
              <PrintSectionHeading title={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)} />
              <MaterialItemsPrintTable
                items={suppliedProductItems}
                locale={locale}
                translate={translate}
                entityHeader={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)}
                emptyLabel={translate("No supplied product lines", "لا توجد بنود منتجات موردة")}
                showUnit={false}
              />
            </div>
          ) : null}

          {materialItems.length > 0 ? (
            <div className="flex flex-col gap-2">
              <PrintSectionHeading title={getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale)} />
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
  );
}
