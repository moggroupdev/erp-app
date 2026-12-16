import { PrintAppliedFilters, PrintTable } from "../components";
import { getProductUnitStateLabel, PRODUCT_UNIT_STATE_VALUES } from "@/lib/constants/enums/derived/product-unit-states";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductUnitListItem } from "@/types/product-unit";

/** Fixed widths keep columns aligned across pages of the same table. */
const COLUMN_WIDTHS = ["4%", "12%", "11%", "22%", "10%", "17%", "8%", "8%", "8%"] as const;

export default function ProductUnitsListPrintDocument({
  units,
  appliedFilters = [],
}: {
  units: ProductUnitListItem[];
  appliedFilters?: { label: string; value: string }[];
}) {
  const hasFilters = appliedFilters.length > 0;
  const { locale, translate, translation } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  const headers = [
    "#",
    translate("Serial number", "الرقم التسلسلي"),
    translate("Supplier serial", "مسلسل المورد"),
    translate("Product", "المنتج"),
    translate("Contract review", "مراجعة العقد"),
    translate("Customer", "العميل"),
    translate("Customer received", "استلام العميل"),
    translate("Warranty end", "نهاية الضمان"),
    translate("State", "الحالة"),
  ];

  const rows = units.map((unit, index) => [
    String(index + 1),
    unit.serialNumber,
    unit.supplierSerialNumber || "-",
    <span key="product" className="flex flex-col gap-0.5">
      <span className="leading-relaxed">{unit.product.title}</span>
      <span className="text-gray-600">
        <span className="font-mono">{unit.product.code}</span>
        {" · "}
        {formatDimensionLabelText(unit.productDimension, translation.productDimensionUnit)}
      </span>
    </span>,
    unit.contract.legacyNumber?.trim() || unit.contract.code,
    unit.customer.name,
    unit.customerReceivedAt ? formatDate(unit.customerReceivedAt, locale) : "-",
    unit.warrantyEndsAt ? formatDate(unit.warrantyEndsAt, locale) : "-",
    getProductUnitStateLabel(unit.state, locale),
  ]);

  const stateCounts = PRODUCT_UNIT_STATE_VALUES.map((state) => ({
    state,
    count: units.filter((unit) => unit.state === state).length,
  }));

  return (
    <div className="flex flex-col gap-5 text-xs text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Product Units List", "قائمة المعدّات")}
          </p>
          <h1 className="text-2xl font-semibold">
            {hasFilters ? translate("Selected Product Units", "المعدّات المحددة") : translate("All Product Units", "جميع المعدّات")}
          </h1>
          <p className="text-[10px] text-gray-500">{printedAt}</p>
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      <PrintAppliedFilters filters={appliedFilters} />

      <PrintTable
        headers={headers}
        rows={rows}
        columnWidths={[...COLUMN_WIDTHS]}
        monoColumnIndexes={[1, 2, 4]}
        noWrapIndexes={[0, 6, 7]}
        tableClassName="break-before-avoid text-[9px] [&_td]:align-top"
        emptyLabel={translate("No product units", "لا توجد معدّات")}
      />

      <footer className="mt-1 flex break-inside-avoid flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-gray-300 pt-3 text-[10px] text-gray-700">
        <span className="font-semibold tracking-wide uppercase">{translate("Document Total", "إجمالي المستند")}</span>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <span className="font-semibold text-gray-900">{units.length}</span> {translate("product units", "معدّة")}
          </span>
          {stateCounts.map(({ state, count }) => (
            <span key={state}>
              {getProductUnitStateLabel(state, locale)}: <span className="font-semibold text-gray-900">{count}</span>
            </span>
          ))}
        </span>
      </footer>
    </div>
  );
}
