import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";
import { buildProductUnitLifecycle } from "@/app/[locale]/(inner)/products/units/helpers";
import useLocations from "@/hooks/reference/use-locations";
import { getProductUnitStateLabel } from "@/lib/constants/enums/derived/product-unit-states";
import { getWarrantyStatusLabel } from "@/lib/constants/enums/derived/warranty-statuses";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductUnitDetailed } from "@/types/product-unit";

export default function ProductUnitPrintDocument({ unit }: { unit: ProductUnitDetailed }) {
  const { locale, translate, translation } = useI18n();
  const { helpers } = useLocations();
  const headerSrc =
    typeof window !== "undefined" ? `${window.location.origin}/images/document-header.png` : "/images/document-header.png";
  const companyName = translate("MOG 10th of Ramadan Company", "شركة موج العاشر من رمضان");
  const printedAt = formatDateAndTime(new Date(), locale);

  const { contract, customer, reception, contractItem } = unit;
  const contractNumber = contract.legacyNumber?.trim() || contract.code;
  const receptionNumber = reception
    ? reception.legacyNumber != null
      ? String(reception.legacyNumber)
      : reception.code
    : null;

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
    ? [address.addressLine, locationText].filter(Boolean).join(", ") || "-"
    : contract.legacyNumber
      ? "-"
      : translate("Factory", "المصنع");

  const lifecycleRows = buildProductUnitLifecycle(unit).map((step) => [
    translate(step.label.en, step.label.ar),
    step.date
      ? step.key === "created"
        ? formatDateAndTime(step.date, locale)
        : formatDate(step.date, locale)
      : translate("Not yet", "لم يتم بعد"),
  ]);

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
                  {translate("Product Unit Sheet", "بطاقة المعدّة")}
                </p>
                <h1 className="font-mono text-2xl font-semibold">{unit.serialNumber}</h1>
              </div>
            </header>
          </td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="align-top">
            <div className="flex flex-col gap-5">
              <section className="flex flex-col gap-3">
                <PrintSectionHeading title={translate("Unit", "المعدّة")} titleClassName="text-[11px] font-semibold" />
                <div className="grid grid-cols-2 gap-x-8 gap-y-3 [&>div>span:last-child]:text-[11px]">
                  <PrintDetail label={translate("Serial number", "الرقم التسلسلي")} value={unit.serialNumber} mono />
                  <PrintDetail
                    label={translate("Supplier serial", "مسلسل المورد")}
                    value={unit.supplierSerialNumber || "-"}
                    mono
                  />
                  <PrintDetail label={translate("Product", "المنتج")} value={unit.product.title} />
                  <PrintDetail label={translate("Product code", "كود المنتج")} value={unit.product.code} mono />
                  <PrintDetail
                    label={translate("Dimensions", "الأبعاد")}
                    value={formatDimensionLabelText(unit.productDimension, translation.productDimensionUnit)}
                  />
                  <PrintDetail label={translate("State", "الحالة")} value={getProductUnitStateLabel(unit.state, locale)} />
                  <PrintDetail
                    label={translate("Warranty", "الضمان")}
                    value={getWarrantyStatusLabel(unit.warrantyStatus, locale)}
                  />
                  <PrintDetail label={translate("Entered at", "تاريخ الادخال")} value={formatDateAndTime(unit.createdAt, locale)} />
                  <PrintDetail label={translate("Entered by", "أدخل بواسطة")} value={unit.createdBy.name} />
                </div>
              </section>

              <hr className="border-gray-300" />

              <section className="flex flex-col gap-3">
                <PrintSectionHeading
                  title={translate("Contract and customer", "العقد والعميل")}
                  titleClassName="text-[11px] font-semibold"
                />
                <div className="grid grid-cols-2 gap-x-8 gap-y-3 [&>div>span:last-child]:text-[11px]">
                  <PrintDetail label={translate("Contract review", "مراجعة العقد")} value={contractNumber} mono />
                  <PrintDetail label={translate("Contract code", "كود مراجعة العقد")} value={contract.code} mono />
                  <PrintDetail
                    label={translate("Work order number", "رقم أمر الشغل")}
                    value={contract.legacyWorkOrderNumber || "-"}
                    mono
                  />
                  <PrintDetail
                    label={translate("Delivery time", "موعد التسليم")}
                    value={contract.deliveryTime ? formatDateAndTime(contract.deliveryTime, locale) : "-"}
                  />
                  <PrintDetail label={translate("Customer", "العميل")} value={customer.name} />
                  <PrintDetail label={translate("Phone", "الهاتف")} value={customer.phone || "-"} mono />
                  <PrintDetail label={translate("Delivery address", "عنوان التسليم")} value={addressText} />
                  {contractItem.title?.trim() ? (
                    <PrintDetail label={translate("Line description", "بيان البند")} value={contractItem.title.trim()} />
                  ) : null}
                </div>
              </section>

              <hr className="border-gray-300" />

              <section className="flex flex-col gap-3">
                <PrintSectionHeading
                  title={translate("Reception voucher", "سند الاستلام")}
                  titleClassName="text-[11px] font-semibold"
                />
                {reception ? (
                  <div className="grid grid-cols-2 gap-x-8 gap-y-3 [&>div>span:last-child]:text-[11px]">
                    <PrintDetail
                      label={translate("Reception voucher number", "رقم سند الاستلام")}
                      value={receptionNumber ?? "-"}
                      mono
                    />
                    <PrintDetail label={translate("Date", "التاريخ")} value={formatDate(reception.receivedAt, locale)} />
                    {reception.notes?.trim() ? (
                      <PrintDetail label={translate("Notes", "الملاحظات")} value={reception.notes.trim()} />
                    ) : null}
                  </div>
                ) : (
                  <p className="text-[10px] text-gray-500">{translate("Not received by the customer yet", "لم تُستلم من العميل بعد")}</p>
                )}
              </section>

              <hr className="border-gray-300" />

              <section className="flex flex-col gap-3">
                <PrintSectionHeading
                  title={translate("Lifecycle", "دورة حياة المعدّة")}
                  titleClassName="text-[11px] font-semibold"
                />
                <PrintTable
                  headers={[translate("Step", "المرحلة"), translate("Date", "التاريخ")]}
                  rows={lifecycleRows}
                  columnWidths={["50%", "50%"]}
                  tableClassName="text-[9px] [&_td]:align-top"
                  emptyLabel={translate("No lifecycle data", "لا توجد بيانات")}
                />
              </section>

              {unit.notes?.trim() ? (
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-gray-500">{translate("Notes", "الملاحظات")}</span>
                  <p className="text-[11px] leading-relaxed font-medium whitespace-pre-wrap text-gray-900">
                    {unit.notes.trim()}
                  </p>
                </div>
              ) : null}

              <hr className="mt-6 border-gray-300" />

              <section className="[&>div>span]:!text-[8px]">
                <PrintDetail label={translate("Printing date", "تاريخ الطباعة")} value={printedAt} valueClassName="!text-[8px]" />
              </section>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
