import { useI18n } from "@/lib/i18n/hooks";
import { PrintAppliedFilters, PrintTable } from "../components";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import { getLegacyIssuePermitTypeLabel } from "@/lib/constants/enums/legacy-issue-permit-types";
import { getProductionSubDepartmentLabel } from "@/lib/constants/enums/production-sub-departments";
import type { LegacyIssuePermitWithEmptyItems } from "@/types/legacy-issue-permit";

export default function LegacyIssuePermitEmptyItemPermitsPrintDocument({
  permits,
  appliedFilters = [],
}: {
  permits: LegacyIssuePermitWithEmptyItems[];
  appliedFilters?: { label: string; value: string }[];
}) {
  const { locale, translate } = useI18n();
  const logoSrc = typeof window !== "undefined" ? `${window.location.origin}/images/logo.png` : "/images/logo.png";
  const printedAt = formatDateAndTime(new Date(), locale);

  const headers = [
    translate("Permit", "الإذن"),
    translate("Date", "التاريخ"),
    translate("Type", "النوع"),
    translate("Department", "القسم"),
    translate("Empty lines", "بنود فارغة"),
    translate("Notes", "الملاحظات"),
  ];

  const rows = permits.map((permit) => {
    const permitMarks = [
      permit.isSst ? "SST" : null,
      permit.isCancelled ? translate("Cancelled", "ملغي") : null,
    ].filter(Boolean);

    return [
      <div key={`${permit.id}-permit`} className="flex flex-col gap-0.5">
        <span className="font-mono">{permit.issuePermitNumber}</span>
        {permitMarks.length > 0 && (
          <span className="text-[9px] text-gray-500">{permitMarks.join(" · ")}</span>
        )}
      </div>,
      formatDate(permit.date, locale),
      getLegacyIssuePermitTypeLabel(permit.permitType, locale),
      permit.productionSubDepartment
        ? getProductionSubDepartmentLabel(permit.productionSubDepartment, locale)
        : "-",
      permit.emptyItemCount,
      <span key={`${permit.id}-notes`} className="whitespace-pre-wrap">
        {permit.notes?.trim() ? permit.notes : "-"}
      </span>,
    ];
  });

  return (
    <div className="flex flex-col gap-5 text-xs text-gray-900">
      <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium tracking-wide text-gray-500 uppercase">
            {translate("Legacy Issue Permits", "أذونات الصرف المرحلية")}
          </p>
          <h1 className="text-2xl font-semibold">
            {translate("Permits with Empty Items", "أذونات ذات بنود فارغة")}
          </h1>
          <p className="text-[10px] text-gray-500">{printedAt}</p>
        </div>
        <img src={logoSrc} alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded object-contain" />
      </header>

      <PrintAppliedFilters filters={appliedFilters} />

      <PrintTable
        headers={headers}
        rows={rows}
        monoColumnIndexes={[0]}
        noWrapIndexes={[0, 1, 4]}
        tableClassName="break-before-avoid text-[9px] [&_td]:align-top"
        emptyLabel={translate("No permits with empty items", "لا توجد أذونات ذات بنود فارغة")}
        columnWidths={["14%", "10%", "22%", "18%", "10%", "26%"]}
      />

      <footer className="mt-1 flex break-inside-avoid items-center justify-between gap-4 border-t border-gray-300 pt-3 text-[10px] text-gray-700">
        <span className="font-semibold tracking-wide uppercase">{translate("Document Total", "إجمالي المستند")}</span>
        <span>
          <span className="font-semibold text-gray-900">{permits.length}</span>{" "}
          {translate("permits", "إذن")}
        </span>
      </footer>
    </div>
  );
}
