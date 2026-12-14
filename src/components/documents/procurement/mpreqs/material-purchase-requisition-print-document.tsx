import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import { PrintDetail, PrintSectionHeading, PrintTable } from "../../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { VAT_PERCENT } from "@/lib/constants/global";
import { getMaterialPurchaseRequisitionRequestingPartyLabel } from "@/lib/constants/enums/production-sub-departments";
import { APPROVAL_DECISIONS, type ApprovalDecision } from "@/lib/constants/enums/approval-decisions";
import type { MaterialPurchaseRequisitionDetailed } from "@/types/material-purchase-requisition";
import {
  computeRequisitionLastPurchaseTotals,
  getRequisitionItemDisplayLastPurchasePrice,
  getRequisitionItemLineTotal,
} from "@/app/[locale]/(inner)/procurement/material-requisitions/helpers";

type MaterialPurchaseRequisitionPrintDocumentProps = {
  requisition: MaterialPurchaseRequisitionDetailed;
  getMainCategoryTitle: (subCategoryId: string | undefined) => string | null;
};

function getDecisionLabel(decision: ApprovalDecision, translate: (en: string, ar: string) => string) {
  if (decision === APPROVAL_DECISIONS.APPROVED) return translate("Approved", "معتمد");
  if (decision === APPROVAL_DECISIONS.REJECTED) return translate("Rejected", "مرفوض");
  return null;
}

function PrintOrgHeader() {
  return (
    <div className="flex flex-col gap-0.5 font-semibold">
      <p className="text-xs text-gray-800">موج العاشر من رمضـــــان</p>
      <p className="text-xs text-gray-800">إدارة المشتريات والمخـازن</p>
      <p className="text-xs text-gray-800">المخــــــــزن الرئيســـــــــــــــي</p>
    </div>
  );
}

function ApprovalSignatureBlock({ title, name }: { title: string; name: string | null }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <p className="text-[9px] font-semibold tracking-wide text-gray-500 uppercase">{title}</p>
      <p className="text-[11px] font-medium text-gray-800">{name ?? "-"}</p>
    </div>
  );
}

function ApprovalGateBlock({
  title,
  decision,
  decidedBy,
  decidedAt,
  reason,
  locale,
  translate,
}: {
  title: string;
  decision: ApprovalDecision;
  decidedBy: string | null;
  decidedAt: Date | null;
  reason: string | null;
  locale: Locale;
  translate: (en: string, ar: string) => string;
}) {
  const decisionLabel = getDecisionLabel(decision, translate);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <p className="text-[9px] font-semibold tracking-wide text-gray-500 uppercase">{title}</p>

      <div className="flex min-h-14 flex-1 flex-col gap-1">
        {decisionLabel ? <p className="text-xs font-semibold text-gray-900">{decisionLabel}</p> : null}
        {decidedBy ? <p className="text-[10px] font-medium text-gray-800">{decidedBy}</p> : null}
        {decidedAt ? <p className="text-[10px] text-gray-500">{formatDateAndTime(decidedAt, locale)}</p> : null}
        {reason ? (
          <p className="text-[9px] text-gray-600">
            <span className="font-medium text-gray-500">{translate("Reason", "السبب")}:</span> {reason}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function MaterialPurchaseRequisitionPrintDocument({
  requisition,
  getMainCategoryTitle,
}: MaterialPurchaseRequisitionPrintDocumentProps) {
  const { locale, translate, translation } = useI18n();
  const currency = translation.currency;
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  const { subtotal, vat, grandTotal, missingPriceCount } = useMemo(
    () => computeRequisitionLastPurchaseTotals(requisition.items),
    [requisition.items],
  );

  const itemHeaders = [
    translate("Material", "الصنف"),
    translate("Code", "الكود"),
    translate("Category", "الفئة"),
    translate("Unit", "الوحدة"),
    translate("Qty Requested", "الكمية المطلوبة"),
    translate("Balance", "الرصيد"),
    translate(`Last Purchase Price (${currency})`, `آخر سعر شراء (${currency})`),
    translate(`Total (${currency})`, `الإجمالي (${currency})`),
    translate("Last Purchase Date", "تاريخ آخر شراء"),
    translate("Last Purchase Vendor", "آخر مورد"),
    translate("Notes", "الملاحظات"),
  ];

  const itemRows = requisition.items.map((item) => {
    const displayLastPurchasePrice = getRequisitionItemDisplayLastPurchasePrice(item);
    const lineTotal = getRequisitionItemLineTotal(item);

    return [
      item.material.title,
      item.materialCode,
      getMainCategoryTitle(item.material.subCategoryId) || "",
      getMaterialUnitLabel(item.unitOfMeasurementSelected, locale),
      formatQuantity(item.quantityRequested),
      "",
      displayLastPurchasePrice != null ? formatMoney(displayLastPurchasePrice) : "",
      lineTotal != null ? formatMoney(lineTotal) : "",
      item.lastPurchaseDate ? formatDate(item.lastPurchaseDate, locale) : "",
      item.lastPurchaseVendor || "",
      item.notes || "",
    ];
  });

  const itemFooterRows = [
    [translate(`Total (${currency})`, `الإجمالي (${currency})`), "", "", "", "", "", "", formatMoney(subtotal), "", "", ""],
    [
      translate(`VAT (${VAT_PERCENT}%)`, `ضريبة القيمة المضافة (${VAT_PERCENT}%)`),
      "",
      "",
      "",
      "",
      "",
      "",
      formatMoney(vat),
      "",
      "",
      "",
    ],
    [
      translate(`Grand Total (${currency})`, `الإجمالي الكلي (${currency})`),
      "",
      "",
      "",
      "",
      "",
      "",
      formatMoney(grandTotal),
      "",
      "",
      "",
    ],
  ];

  const signatureParties = [
    {
      title: translate("Warehouse Keeper", "أمين المخزن"),
      name: requisition.createdBy.name,
    },
    ...(requisition.productionSubDepartmentManager
      ? [
          {
            title: translate("Department Manager", "رئيس القسم"),
            name: requisition.productionSubDepartmentManager.name,
          },
        ]
      : []),
  ];

  const approvalGates = [
    {
      title: translate("Planning & Follow Up", "التخطيط والمتابعة"),
      decision: requisition.planningDecision,
      decidedBy: requisition.planningDecidedBy?.name ?? null,
      decidedAt: requisition.planningDecidedAt,
      reason: requisition.planningDecisionReason,
    },
    {
      title: translate("Inventory Control", "مراقبة المخزون"),
      decision: requisition.inventoryControlDecision,
      decidedBy: requisition.inventoryControlDecidedBy?.name ?? null,
      decidedAt: requisition.inventoryControlDecidedAt,
      reason: requisition.inventoryControlDecisionReason,
    },
    {
      title: translate("Confirmed", "يُعتمد"),
      decision: requisition.managerDecision,
      decidedBy: requisition.managerDecidedBy?.name ?? null,
      decidedAt: requisition.managerDecidedAt,
      reason: requisition.managerDecisionReason,
    },
  ];

  // thead repeats on each printed page. Column headers stay on the items table.
  return (
    <table className="w-full border-collapse text-xs text-gray-900">
      <thead className="table-header-group break-inside-avoid">
        <tr>
          <td className="pb-5">
            <header className="grid grid-cols-3 items-center gap-4 border-b border-gray-300 bg-white pb-2">
              <PrintOrgHeader />
              <div className="flex flex-col items-center gap-1 text-center">
                <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
                  {translate("Material Purchase Requisition", "طلب شراء خامات")}
                </p>
                <h1 className="font-mono text-2xl font-semibold">{requisition.code}</h1>
              </div>
              <div className="flex justify-end">
                <img src={logoSrc} alt="" width={100} height={100} className="h-24 w-24 shrink-0 rounded object-contain" />
              </div>
            </header>
          </td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="align-top">
            <div className="flex flex-col gap-5">
              <section className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs sm:grid-cols-4">
                <PrintDetail label={translate("Printing Date", "تاريخ الطباعة")} value={printedAt} />
                <PrintDetail
                  label={translate("Requisition Date", "تاريخ طلب الشراء")}
                  value={formatDateAndTime(requisition.createdAt, locale)}
                />
                <PrintDetail
                  label={translate("Requesting Party", "جهة الطلب")}
                  value={getMaterialPurchaseRequisitionRequestingPartyLabel(
                    requisition.forStock,
                    requisition.productionSubDepartment,
                    locale,
                  )}
                />
                {requisition.notes ? (
                  <PrintDetail label={translate("Notes", "الملاحظات")} value={requisition.notes} />
                ) : null}
              </section>

              <hr className="border-gray-300" />

              <section className="flex flex-col gap-2.5">
                <PrintTable
                  headers={itemHeaders}
                  rows={itemRows}
                  footerRows={itemFooterRows}
                  monoColumnIndexes={[1]}
                  noWrapIndexes={[1, 4, 5, 6, 7, 8]}
                  tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
                  emptyLabel={translate("No items in this requisition", "لا توجد بنود في هذا الطلب")}
                />
                {missingPriceCount > 0 ? (
                  <p className="text-ochre-700 text-[9px] leading-relaxed">
                    {translate(
                      `${missingPriceCount} item(s) without a last purchase price were excluded from this total estimate.`,
                      `تم استبعاد ${missingPriceCount} بند/بنود بدون آخر سعر شراء من هذا التقدير الإجمالي.`,
                    )}
                  </p>
                ) : null}
              </section>

              <section className="break-inside-avoid pt-2">
                <div className="flex gap-6">
                  {signatureParties.map((party) => (
                    <ApprovalSignatureBlock key={party.title} title={party.title} name={party.name} />
                  ))}
                  {approvalGates.map((gate) => (
                    <ApprovalGateBlock key={gate.title} locale={locale} translate={translate} {...gate} />
                  ))}
                </div>
              </section>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
