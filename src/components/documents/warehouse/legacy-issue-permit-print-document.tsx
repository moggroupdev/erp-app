import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintTable } from "../components";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { getLegacyIssuePermitTypeLabel, LEGACY_ISSUE_PERMIT_TYPES } from "@/lib/constants/enums/legacy-issue-permit-types";
import { getLegacyIssuePermitMaintenanceOrderTypeLabel } from "@/lib/constants/enums/legacy-issue-permit-maintenance-order-types";
import { getProductionSubDepartmentLabel } from "@/lib/constants/enums/production-sub-departments";
import type { LegacyIssuePermitDetailed } from "@/types/legacy-issue-permit";

type LegacyIssuePermitPrintDocumentProps = {
  transaction: LegacyIssuePermitDetailed;
  getMainCategoryTitle: (subCategoryId: string | undefined) => string | null;
};

export function getLegacyIssuePermitPrintTitle(issuePermitNumber: string, translate: (en: string, ar: string) => string) {
  return `${translate("Issue Permit", "إذن صرف")} - ${issuePermitNumber}`;
}

function PrintOrgHeader() {
  return (
    <div className="flex flex-col gap-0.5 font-semibold">
      <p className="text-[10px] text-gray-800">شركة بورسعيد لصناعة المعادن</p>
      <p className="text-[10px] text-gray-800">مــــــــوج العــــــاشر من رمضــــــان</p>
    </div>
  );
}

function SignatureLineBlock({ title }: { title: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className="text-[9px] leading-snug font-medium text-gray-800">{title}</p>
      <div className="mt-auto border-b border-gray-400 pt-6" />
    </div>
  );
}

export default function LegacyIssuePermitPrintDocument({
  transaction,
  getMainCategoryTitle,
}: LegacyIssuePermitPrintDocumentProps) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";

  const cancellationDetails: { label: string; value: string; mono?: boolean }[] = [];
  if (transaction.isCancelled) {
    if (transaction.cancelledByUser) {
      cancellationDetails.push({
        label: translate("Cancelled by", "ألغاه"),
        value: transaction.cancelledByUser.name,
      });
    }
    if (transaction.cancellationReason?.trim()) {
      cancellationDetails.push({
        label: translate("Cancellation reason", "سبب الإلغاء"),
        value: transaction.cancellationReason.trim(),
      });
    }
  }

  const dateRowDetails: { label: string; value: string; mono?: boolean }[] = [
    {
      label: translate("Issue Permit Date", "تاريخ إذن الصرف"),
      value: formatDate(transaction.date, locale),
    },
  ];

  const orderRowDetails: { label: string; value: string; mono?: boolean }[] = [
    {
      label: translate("Issue Order Number", "رقم طلب الصرف"),
      value: transaction.issueOrderNumber || "-",
      mono: !!transaction.issueOrderNumber,
    },
    {
      label: translate("Issue Order Date", "تاريخ طلب الصرف"),
      value: transaction.issueOrderDate ? formatDate(transaction.issueOrderDate, locale) : "-",
    },
  ];

  const otherDetails: { label: string; value: string; mono?: boolean }[] = [
    {
      label: translate("Production Department", "قسم الانتاج"),
      value: transaction.productionSubDepartment
        ? getProductionSubDepartmentLabel(transaction.productionSubDepartment, locale)
        : "-",
    },
    {
      label: translate("Permit Type", "نوع الإذن"),
      value: getLegacyIssuePermitTypeLabel(transaction.permitType, locale),
    },
  ];

  if (transaction.permitType === LEGACY_ISSUE_PERMIT_TYPES.CONTRACT_REVIEW) {
    otherDetails.push({
      label: translate("Contract review number", "رقم مراجعة العقد"),
      value: transaction.contractNumber || "-",
      mono: !!transaction.contractNumber,
    });
  }

  if (transaction.permitType === LEGACY_ISSUE_PERMIT_TYPES.MAINTENANCE_ORDER) {
    otherDetails.push(
      {
        label: translate("Maintenance Order Number", "رقم أمر الشغل"),
        value: transaction.maintenanceOrderNumber || "-",
        mono: !!transaction.maintenanceOrderNumber,
      },
      {
        label: translate("Maintenance Type", "نوع الصيانة"),
        value: transaction.maintenanceOrderType
          ? getLegacyIssuePermitMaintenanceOrderTypeLabel(transaction.maintenanceOrderType, locale)
          : "-",
      },
    );
  }

  if (
    transaction.permitType === LEGACY_ISSUE_PERMIT_TYPES.CONTRACT_REVIEW ||
    transaction.permitType === LEGACY_ISSUE_PERMIT_TYPES.MAINTENANCE_ORDER
  ) {
    const customerValue = transaction.hasMultipleCustomers
      ? translate("Multiple customers", "عملاء متعددون")
      : transaction.customer
        ? transaction.customer.name
        : "-";
    otherDetails.push({
      label: translate("Customer", "العميل"),
      value: customerValue,
    });
  }

  const itemHeaders = [
    "#",
    translate("Material", "المادة"),
    translate("Code", "الكود"),
    translate("Category", "الفئة"),
    translate("Unit", "الوحدة"),
    translate("Quantity", "الكمية"),
    translate("Notes", "الملاحظات"),
  ];

  const itemRows = transaction.items.map((item, index) => [
    String(index + 1),
    item.material?.title || "-",
    item.materialCode || "-",
    getMainCategoryTitle(item.material?.subCategoryId) || "-",
    item.unitOfMeasurementSelected ? getMaterialUnitLabel(item.unitOfMeasurementSelected, locale) : "-",
    item.quantity == null ? "-" : formatQuantity(item.quantity),
    item.notes?.trim() ? <span className="whitespace-pre-wrap">{item.notes}</span> : "-",
  ]);

  // thead repeats on each printed page.
  return (
    <table className="w-full border-collapse text-xs text-gray-900">
      <thead className="table-header-group break-inside-avoid">
        <tr>
          <td className="pb-5">
            <header className="grid grid-cols-3 items-center gap-4 border-b border-gray-300 bg-white pb-2">
              <PrintOrgHeader />
              <div className="flex flex-col items-center gap-1 text-center">
                <p className="text-xs font-semibold text-gray-800">
                  {transaction.isSst
                    ? translate("Issue Permit (SST)", "إذن صرف (SST)")
                    : translate("Issue Permit (Materials / Tools)", "إذن صرف (مواد / عدد وأدوات)")}
                </p>
                <div className="flex items-center justify-center gap-2">
                  <p
                    className={`font-mono text-lg font-semibold text-gray-800 ${transaction.isCancelled ? "line-through" : ""}`}
                  >
                    {transaction.issuePermitNumber}
                  </p>
                  {transaction.isCancelled ? (
                    <span className="bg-clay-100 text-clay-700 rounded-md px-2 py-0.5 text-[11px] leading-none font-semibold">
                      {translate("Cancelled", "ملغي")}
                    </span>
                  ) : null}
                </div>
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
              {cancellationDetails.length > 0 ? (
                <>
                  <section className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
                    {cancellationDetails.map((detail) => (
                      <PrintDetail
                        key={detail.label}
                        label={detail.label}
                        value={detail.value}
                        mono={detail.mono}
                        valueClassName="text-[10px]"
                      />
                    ))}
                  </section>
                  <hr className="border-gray-300" />
                </>
              ) : null}

              <section className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
                {dateRowDetails.map((detail) => (
                  <PrintDetail
                    key={detail.label}
                    label={detail.label}
                    value={detail.value}
                    mono={detail.mono}
                    valueClassName="text-[10px]"
                  />
                ))}
              </section>

              <section className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
                {orderRowDetails.map((detail) => (
                  <PrintDetail
                    key={detail.label}
                    label={detail.label}
                    value={detail.value}
                    mono={detail.mono}
                    valueClassName="text-[10px]"
                  />
                ))}
              </section>

              <section className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
                {otherDetails.map((detail) => (
                  <PrintDetail
                    key={detail.label}
                    label={detail.label}
                    value={detail.value}
                    mono={detail.mono}
                    valueClassName="text-[10px]"
                  />
                ))}
              </section>

              {transaction.notes?.trim() ? (
                <section className="flex flex-col gap-1">
                  <span className="text-[10px] text-gray-500">{translate("Notes", "الملاحظات")}</span>
                  <p className="text-xs font-medium whitespace-pre-wrap">{transaction.notes}</p>
                </section>
              ) : null}

              <hr className="border-gray-300" />

              <section className="flex flex-col gap-2.5">
                <PrintTable
                  headers={itemHeaders}
                  rows={itemRows}
                  monoColumnIndexes={[2]}
                  noWrapIndexes={[0, 2, 4, 5]}
                  columnWidths={["5%", "30%", "13%", "14%", "9%", "9%", "20%"]}
                  tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
                  emptyLabel={translate("No items in this transaction", "لا توجد بنود في هذه الحركة")}
                />
              </section>

              <section className="break-inside-avoid pt-2">
                <div className="flex items-stretch gap-8">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-[8px] font-semibold tracking-wide text-gray-500 uppercase">
                      {translate("Permit Editor", "محرر الإذن")}
                    </p>
                    <p className="text-[9px] font-medium text-gray-800">{transaction.creator.name}</p>
                  </div>
                  <SignatureLineBlock
                    title={translate(
                      "I received the items listed on this permit and I acknowledge my responsibility for them",
                      "استلمت الأصناف المبينة وأقر بمسؤوليتي عنها",
                    )}
                  />
                  <SignatureLineBlock
                    title={translate(
                      "Issued and recorded in the warehouse keeper ledger",
                      "تم الصرف وقيد بدفتر أمين المخزن",
                    )}
                  />
                </div>
              </section>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
