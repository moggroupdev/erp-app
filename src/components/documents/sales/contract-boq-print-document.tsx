import Image from "next/image";
import { getContractBoqSkipReasonLabel } from "@/lib/constants/enums/derived/contract-boq-skip-reasons";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import {
  getProductionSubDepartmentLabel,
  type ProductionSubDepartment,
} from "@/lib/constants/enums/production-sub-departments";
import { UNCATEGORIZED_ID } from "@/lib/helpers/bom-display";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import { translate as translateForLocale } from "@/lib/i18n/utils";
import type { ContractDetailed, ContractProductItem } from "@/types/contract";
import type { ContractBoq, ContractBoqLine, ContractBoqSkipped } from "@/types/contract-boq";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../components";

export type ContractBoqView = "department" | "total";

export type ContractBoqSelectedLine = {
  item: ContractProductItem;
  /** Line number used on the contract review page. */
  number: number;
  quantity: number;
};

export function getContractBoqDepartmentKey(department: ProductionSubDepartment | null): string {
  return department ?? UNCATEGORIZED_ID;
}

export function getContractBoqDepartmentLabel(department: ProductionSubDepartment | null, locale: Locale) {
  return department
    ? getProductionSubDepartmentLabel(department, locale)
    : translateForLocale(locale, "Uncategorized", "غير مصنف");
}

/** Limits the BOQ to the chosen departments and recomputes the overall totals from them. */
export function filterContractBoqByDepartments(boq: ContractBoq, departmentKeys: string[]): ContractBoq {
  const keys = new Set(departmentKeys);
  const groups = boq.groups.filter((group) => keys.has(getContractBoqDepartmentKey(group.department)));
  if (groups.length === boq.groups.length) return boq;

  const quantityByCode = new Map<string, number>();
  for (const group of groups) {
    for (const line of group.lines) {
      quantityByCode.set(line.materialCode, (quantityByCode.get(line.materialCode) ?? 0) + line.quantity);
    }
  }
  // Walking the server totals keeps their order.
  const totals = boq.totals.flatMap((line) => {
    const quantity = quantityByCode.get(line.materialCode);
    return quantity === undefined ? [] : [{ ...line, quantity }];
  });
  return { ...boq, groups, totals };
}

const MATERIAL_COLUMN_WIDTHS = ["20%", "50%", "14%", "16%"];
const TABLE_CLASS_NAME = "text-[10px] wrap-break-word [&_td]:py-1.5 [&_th]:py-1.5";

function MaterialsPrintTable({ lines }: { lines: ContractBoqLine[] }) {
  const { locale, translate } = useI18n();

  return (
    <PrintTable
      headers={[
        translate("Material Code", "كود"),
        translate("Material Name", "الصنف"),
        translate("Unit", "الوحدة"),
        translate("Quantity", "الكمية"),
      ]}
      rows={lines.map((line) => [
        line.materialCode,
        line.materialTitle,
        getMaterialUnitLabel(line.unitOfMeasurement, locale),
        formatQuantity(line.quantity),
      ])}
      columnWidths={MATERIAL_COLUMN_WIDTHS}
      monoColumnIndexes={[0]}
      wrapHeaders
      tableClassName={TABLE_CLASS_NAME}
      emptyLabel={translate("No materials found for the selected lines", "لا توجد مواد للبنود المختارة")}
    />
  );
}

function SelectedProductsPrintTable({
  lines,
  skipped,
}: {
  lines: ContractBoqSelectedLine[];
  skipped: ContractBoqSkipped[];
}) {
  const { locale, translate, translation } = useI18n();
  const skipReasonById = new Map(skipped.map((line) => [line.contractItemId, line.reason]));
  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <section className="flex flex-col gap-2">
      <PrintSectionHeading
        title={translate("Target products", "المنتجات المستهدفة")}
        subtitle={translate(
          "Products and quantities covered by this bill of quantities. The material requirements below are calculated from these quantities.",
          "المنتجات والكميات التي يغطيها جدول الكميات هذا. حُسبت احتياجات المواد أدناه بناءً على هذه الكميات.",
        )}
      />
      <PrintTable
        headers={[
          "#",
          translate("Product Code", "كود المنتج"),
          translate("Product", "المنتج"),
          translate("Dimension", "المقاس"),
          translate("Quantity", "الكمية"),
        ]}
        rows={lines.map(({ item, number, quantity }) => {
          const skipReason = skipReasonById.get(item.id);
          return [
            String(number),
            item.product.code,
            skipReason ? (
              <span key="product">
                {item.product.title}{" "}
                <span className="text-gray-600">
                  ({translate("Not included", "غير مضمَّن")}: {getContractBoqSkipReasonLabel(skipReason, locale)})
                </span>
              </span>
            ) : (
              item.product.title
            ),
            formatDimensionLabelText(item.productDimension, translation.productDimensionUnit),
            String(quantity),
          ];
        })}
        footerRow={["", translate("Total", "الإجمالي"), "", "", String(totalQuantity)]}
        columnWidths={["6%", "18%", "38%", "22%", "16%"]}
        monoColumnIndexes={[1]}
        wrapHeaders
        tableClassName={TABLE_CLASS_NAME}
        emptyLabel={translate("No target products", "لا توجد منتجات مستهدفة")}
      />
    </section>
  );
}

export default function ContractBoqPrintDocument({
  contract,
  boq,
  selectedLines,
  view,
  showProducts,
  departmentsFiltered,
}: {
  contract: ContractDetailed;
  boq: ContractBoq;
  selectedLines: ContractBoqSelectedLine[];
  view: ContractBoqView;
  showProducts: boolean;
  departmentsFiltered: boolean;
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  return (
    <div className="flex flex-col gap-5 text-xs text-gray-900">
      <header className="flex items-center justify-between gap-4 border-b border-gray-300 pb-3">
        <div className="flex flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Contract Review", "مراجعة عقد")} - <span className="font-mono text-xs">{contract.code}</span>
          </p>
          <h1 className="text-2xl font-semibold">{translate("Bill of Quantities", "جدول الكميات")}</h1>
        </div>
        <Image
          src={logoSrc}
          alt=""
          width={72}
          height={72}
          className="h-18 w-18 shrink-0 rounded object-contain"
          loading="eager"
          unoptimized
        />
      </header>

      <section className="grid grid-cols-3 gap-x-8 gap-y-2">
        <PrintDetail label={translate("Customer", "العميل")} value={contract.customer.name} />
        {contract.legacyNumber ? (
          <PrintDetail label={translate("Legacy number", "رقم مراجعة العقد")} value={contract.legacyNumber} mono />
        ) : null}
        {contract.legacyWorkOrderNumber ? (
          <PrintDetail label={translate("Work order number", "رقم أمر الشغل")} value={contract.legacyWorkOrderNumber} mono />
        ) : null}
        <PrintDetail
          label={translate("Grouping", "طريقة العرض")}
          value={view === "total" ? translate("Total", "الإجمالي") : translate("By department", "حسب القسم")}
        />
        {departmentsFiltered ? (
          <PrintDetail
            label={translate("Departments", "الأقسام")}
            value={boq.groups
              .map((group) => getContractBoqDepartmentLabel(group.department, locale))
              .join(translate(", ", "، "))}
          />
        ) : null}
        <PrintDetail label={translate("Materials count", "عدد المواد")} value={String(boq.totals.length)} />
      </section>

      <hr className="border-gray-300" />

      {showProducts ? (
        <>
          <SelectedProductsPrintTable lines={selectedLines} skipped={boq.skipped} />
          <hr className="border-gray-300" />
        </>
      ) : null}

      {view === "total" ? (
        <section className="flex flex-col gap-2">
          <PrintSectionHeading title={translate("Total materials", "إجمالي المواد")} />
          <MaterialsPrintTable lines={boq.totals} />
        </section>
      ) : (
        boq.groups.map((group) => (
          <section key={getContractBoqDepartmentKey(group.department)} className="flex flex-col gap-2">
            <PrintSectionHeading title={getContractBoqDepartmentLabel(group.department, locale)} />
            <MaterialsPrintTable lines={group.lines} />
          </section>
        ))
      )}

      <div className="mt-6 flex break-inside-avoid flex-col gap-1">
        <hr className="border-gray-300" />
        <p className="text-[8px] text-gray-700">
          <span className="font-semibold text-gray-900">{translate("Printing date", "تاريخ الطباعة")}:</span> {printedAt}
        </p>
      </div>
    </div>
  );
}
