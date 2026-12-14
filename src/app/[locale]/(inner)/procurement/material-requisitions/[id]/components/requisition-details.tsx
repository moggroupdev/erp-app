"use client";

import { Badge } from "@mantine/core";
import { ClipboardList } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { getMaterialPurchaseRequisitionRequestingPartyLabel } from "@/lib/constants/enums/production-sub-departments";
import { type MaterialPurchaseRequisitionDetailed } from "@/types/material-purchase-requisition";
import EntityDetails, { CreatorLink, EmptyValue, type DetailRow } from "@/components/ui/entity-details";
import PreGoLiveBadge from "@/components/global/pre-go-live-badge";
import { getRequisitionStatus, getRequisitionStatusLabel } from "../../helpers";

export default function RequisitionDetails({ requisition }: { requisition: MaterialPurchaseRequisitionDetailed }) {
  const { locale, translate } = useI18n();
  const status = getRequisitionStatusLabel(getRequisitionStatus(requisition), translate);

  const rows: DetailRow[] = [
    {
      key: translate("Requisition Number", "رقم طلب الشراء"),
      value: requisition.code,
      mono: true,
      copyText: requisition.code,
    },
    {
      key: translate("Requisition Date", "تاريخ طلب الشراء"),
      value: formatDateAndTime(requisition.createdAt, locale),
    },
    {
      key: translate("Status", "الحالة"),
      value: requisition.isPreGoLive ? (
        <PreGoLiveBadge size="sm" />
      ) : (
        <Badge size="sm" variant="light" color={status.color} radius="md">
          {status.label}
        </Badge>
      ),
    },
    {
      key: translate("Requesting Party", "جهة الطلب"),
      value: getMaterialPurchaseRequisitionRequestingPartyLabel(
        requisition.forStock,
        requisition.productionSubDepartment,
        locale,
      ),
    },
    ...(requisition.productionSubDepartmentManager
      ? [
          {
            key: translate("Department Manager", "رئيس القسم"),
            value: <CreatorLink creator={requisition.productionSubDepartmentManager} />,
          } satisfies DetailRow,
        ]
      : []),

    {
      key: translate("Editor", "المحرر"),
      value: <CreatorLink creator={requisition.createdBy} />,
    },

    {
      key: translate("Notes", "الملاحظات"),
      value: requisition.notes ? (
        <span className="font-normal whitespace-pre-wrap">{requisition.notes}</span>
      ) : (
        <EmptyValue />
      ),
    },
  ];

  return (
    <EntityDetails
      title={requisition.code}
      icon={ClipboardList}
      titleAside={
        requisition.isPreGoLive ? (
          <PreGoLiveBadge size="md" />
        ) : (
          <Badge size="lg" variant="light" color={status.color} radius="md">
            {status.label}
          </Badge>
        )
      }
      rows={rows}
    />
  );
}
