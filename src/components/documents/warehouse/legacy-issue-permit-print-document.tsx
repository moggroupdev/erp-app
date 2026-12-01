import { useI18n } from "@/lib/i18n/hooks";
import { PrintDetail, PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import {
  getLegacyIssuePermitTypeLabel,
  LEGACY_ISSUE_PERMIT_TYPES,
} from "@/lib/constants/enums/legacy-issue-permit-types";
import { getLegacyIssuePermitMaintenanceOrderTypeLabel } from "@/lib/constants/enums/legacy-issue-permit-maintenance-order-types";
import { getProductionSubDepartmentLabel } from "@/lib/constants/enums/production-sub-departments";
import type { LegacyIssuePermitDetailed } from "@/types/legacy-issue-permit";

type LegacyIssuePermitPrintDocumentProps = {
  transaction: LegacyIssuePermitDetailed;
  getMainCategoryTitle: (subCategoryId: string | undefined) => string | null;
};

export function getLegacyIssuePermitPrintTitle(
  issuePermitNumber: string,
  translate: (en: string, ar: string) => string,
) {
  return `${translate("Issue Permit", "إذن صرف")} - ${issuePermitNumber}`;
}

export default function LegacyIssuePermitPrintDocument({
  transaction,
  getMainCategoryTitle,
}: LegacyIssuePermitPrintDocumentProps) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  const details: { label: string; value: string; mono?: boolean }[] = [
    {
      label: translate("Printing Date", "تاريخ الطباعة"),
      value: printedAt,
    },
    {
      label: translate("Issue Permit Date", "تاريخ إذن الصرف"),
      value: formatDate(transaction.date, locale),
    },
    {
      label: translate("Issue Order Number", "رقم طلب الصرف"),
      value: transaction.issueOrderNumber || "-",
      mono: !!transaction.issueOrderNumber,
    },
    {
      label: translate("Issue Order Date", "تاريخ طلب الصرف"),
      value: transaction.issueOrderDate ? formatDate(transaction.issueOrderDate, locale) : "-",
    },
    {
      label: translate("Creator", "المحرر"),
      value: transaction.creator.name,
    },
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
    details.push({
      label: translate("Contract review number", "رقم مراجعة العقد"),
      value: transaction.contractNumber || "-",
      mono: !!transaction.contractNumber,
    });
  }

  if (transaction.permitType === LEGACY_ISSUE_PERMIT_TYPES.MAINTENANCE_ORDER) {
    details.push(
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
        ? `${transaction.customer.name} (${transaction.customer.code})`
        : "-";
    details.push({
      label: translate("Customer", "العميل"),
      value: customerValue,
    });
  }

  if (transaction.isCancelled) {
    details.push({
      label: translate("Status", "الحالة"),
      value: translate("Cancelled", "ملغي"),
    });
  }

  details.push({
    label: translate("Entry Date", "تاريخ الإدخال"),
    value: formatDateAndTime(transaction.createdAt, locale),
  });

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

  return (
    <table className="w-full border-collapse text-xs text-gray-900">
      <thead className="table-header-group break-inside-avoid">
        <tr>
          <td className="pb-5">
            <header className="flex items-center justify-between gap-4 border-b border-gray-300 bg-white pb-2" dir="ltr">
              <img src={logoSrc} alt="" width={100} height={100} className="h-24 w-24 shrink-0 rounded object-contain" />
              <div className="flex flex-col items-end gap-1 text-end">
                <p className="text-[10px] font-medium tracking-wide text-gray-500">
                  {translate("Issue Permit", "إذن صرف")}
                  {transaction.isSst ? " (SST)" : ""}
                </p>
                <h1 className="font-mono text-2xl font-semibold">{transaction.issuePermitNumber}</h1>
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
                {details.map((detail) => (
                  <PrintDetail key={detail.label} label={detail.label} value={detail.value} mono={detail.mono} />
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
                  columnWidths={["6%", "22%", "14%", "16%", "10%", "10%", "22%"]}
                  tableClassName="text-[8px] [&_td]:align-top [&_th]:text-[8px]"
                  emptyLabel={translate("No items in this transaction", "لا توجد بنود في هذه الحركة")}
                />
              </section>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
