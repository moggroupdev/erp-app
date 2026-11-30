"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDisclosure } from "@mantine/hooks";
import { toast } from "sonner";
import { Badge, Button, Menu, Table } from "@mantine/core";
import { ChevronDown, Download, Ellipsis, ExternalLink, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import useHasPermission from "@/hooks/use-has-permission";
import suppliersApi from "@/lib/api/suppliers";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatCertificateAttachmentLabel, repairUtf8MojibakeFilename } from "@/lib/helpers/certificate-filename";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getSemanticStatusColors } from "@/lib/constants/status-colors";
import type { SupplierAdvancePaymentCertificate } from "@/types/supplier";
import ActionsMenu from "@/components/ui/actions-menu";
import EmptySection from "@/components/ui/sections/empty";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import { EmptyValue } from "@/components/ui/entity-details";
import DeleteModal from "@/components/ui/delete-modal";
import SupplierAdvancePaymentCertificateModal from "@/components/global/data-modals/supplier-advance-payment-certificate-modal";

type CertificateStatus = "active" | "upcoming" | "expired";

function todayDateOnly(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getCertificateStatus(validFrom: string, validTo: string): CertificateStatus {
  const today = todayDateOnly();
  const from = validFrom.slice(0, 10);
  const to = validTo.slice(0, 10);
  if (today < from) return "upcoming";
  if (today > to) return "expired";
  return "active";
}

function getStatusPresentation(status: CertificateStatus, translate: (en: string, ar: string) => string) {
  if (status === "active") {
    const tokens = getSemanticStatusColors("success");
    return { label: translate("Active", "سارية"), color: tokens.mantineColor };
  }
  if (status === "upcoming") {
    const tokens = getSemanticStatusColors("warning");
    return { label: translate("Upcoming", "قادمة"), color: tokens.mantineColor };
  }
  return { label: translate("Expired", "منتهية"), color: "gray" as const };
}

export default function AdvancePaymentCertificatesSection({
  supplierId,
  canEdit,
}: {
  supplierId: string;
  canEdit: boolean;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();

  const canRead = useHasPermission(PERMISSIONS.READ_SUPPLIER_ADVANCE_PAYMENT_CERTIFICATES);
  const canAdd = useHasPermission(PERMISSIONS.ADD_SUPPLIER_ADVANCE_PAYMENT_CERTIFICATE);
  const canUpdate = useHasPermission(PERMISSIONS.UPDATE_SUPPLIER_ADVANCE_PAYMENT_CERTIFICATE);
  const canDelete = useHasPermission(PERMISSIONS.DELETE_SUPPLIER_ADVANCE_PAYMENT_CERTIFICATE);

  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [deleteOpened, { open: openDelete, close: closeDelete }] = useDisclosure(false);
  const [certificateToUpdate, setCertificateToUpdate] = useState<SupplierAdvancePaymentCertificate | null>(null);
  const [certificateToDelete, setCertificateToDelete] = useState<SupplierAdvancePaymentCertificate | null>(null);

  const certificatesQuery = useQuery({
    queryKey: queryKeys.suppliers.advancePaymentCertificates(supplierId),
    queryFn: ({ signal }) => suppliersApi.listAdvancePaymentCertificates({ privateRequest, id: supplierId, signal }),
    staleTime: staleTimes.suppliers,
    enabled: canRead,
  });

  const deleteMutation = useMutation({
    mutationFn: (certificateId: string) =>
      suppliersApi.deleteAdvancePaymentCertificate({ privateRequest, id: supplierId, certificateId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.suppliers.advancePaymentCertificates(supplierId),
      });
      handleCloseDelete();
    },
  });

  const openFileMutation = useMutation({
    mutationFn: async (certificate: SupplierAdvancePaymentCertificate) => {
      const blob = await suppliersApi.getAdvancePaymentCertificateFileBlob({
        privateRequest,
        id: supplierId,
        certificateId: certificate.id,
      });
      const url = URL.createObjectURL(blob);
      const opened = window.open(url, "_blank", "noopener,noreferrer");
      if (!opened) {
        URL.revokeObjectURL(url);
        throw new Error(translate("Please allow pop-ups to open the file.", "يرجى السماح بالنوافذ المنبثقة لفتح الملف."));
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    onError: (error) => toast.error(getErrorMessage(locale, error)),
  });

  const downloadFileMutation = useMutation({
    mutationFn: (certificate: SupplierAdvancePaymentCertificate) =>
      suppliersApi.downloadAdvancePaymentCertificateFile({
        privateRequest,
        id: supplierId,
        certificateId: certificate.id,
        originalFilename: certificate.originalFilename
          ? repairUtf8MojibakeFilename(certificate.originalFilename)
          : "certificate",
      }),
    onError: (error) => toast.error(getErrorMessage(locale, error)),
  });

  if (!canRead) return null;

  const certificates = certificatesQuery.data || [];
  const loading = certificatesQuery.isFetching;
  const errorMessage = certificatesQuery.error ? getErrorMessage(locale, certificatesQuery.error) : "";
  const showRowActions = canEdit && (canUpdate || canDelete);

  function handleOpenCreate() {
    setCertificateToUpdate(null);
    openModal();
  }

  function handleOpenEdit(certificate: SupplierAdvancePaymentCertificate) {
    setCertificateToUpdate(certificate);
    openModal();
  }

  function handleOpenDelete(certificate: SupplierAdvancePaymentCertificate) {
    setCertificateToDelete(certificate);
    deleteMutation.reset();
    openDelete();
  }

  function handleCloseDelete() {
    closeDelete();
    setCertificateToDelete(null);
    deleteMutation.reset();
  }

  function handleCloseModal() {
    closeModal();
    setCertificateToUpdate(null);
  }

  return (
    <section className="mt-4 flex flex-col gap-4">
      <SupplierAdvancePaymentCertificateModal
        opened={modalOpened}
        close={handleCloseModal}
        supplierId={supplierId}
        certificateToUpdate={certificateToUpdate}
      />

      <DeleteModal
        opened={deleteOpened}
        onClose={handleCloseDelete}
        title={translate("Delete certificate", "حذف الشهادة")}
        subTitle={translate(
          "Delete this advance payment certificate? This cannot be undone.",
          "حذف شهادة الدفعات المقدمة هذه؟ لا يمكن التراجع عن ذلك.",
        )}
        action={() => {
          if (certificateToDelete) deleteMutation.mutate(certificateToDelete.id);
        }}
        loading={deleteMutation.isPending}
        error={deleteMutation.error ? getErrorMessage(locale, deleteMutation.error) : ""}
      />

      <div className="flex items-center justify-between gap-3">
        <h4 className="text-lg font-semibold text-gray-900">
          {translate("Advance Payment Certificates", "شهادات الدفعات المقدمة")}
        </h4>

        {canEdit && canAdd && (
          <ActionsMenu>
            <Menu.Item leftSection={<Plus size={14} />} onClick={handleOpenCreate}>
              {translate("Add certificate", "إضافة شهادة")}
            </Menu.Item>
          </ActionsMenu>
        )}
      </div>

      {loading ? (
        <LoadingSection message={translate("Loading certificates", "جاري تحميل الشهادات")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("An error occurred while loading certificates", "حدث خطأ أثناء تحميل الشهادات")}
          errorMessage={errorMessage}
          button={{
            text: translate("Retry", "إعادة المحاولة"),
            onClick: () => certificatesQuery.refetch(),
          }}
        />
      ) : certificates.length === 0 ? (
        <EmptySection message={translate("No certificates added", "لا توجد شهادات مسجلة")} />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{translate("Validity", "فترة السريان")}</Table.Th>
                <Table.Th>{translate("Status", "الحالة")}</Table.Th>
                <Table.Th>{translate("Request number", "رقم الطلب")}</Table.Th>
                <Table.Th>{translate("Issued / notice", "الصادر / الإخطار")}</Table.Th>
                <Table.Th>{translate("File", "الملف")}</Table.Th>
                {showRowActions && <Table.Th />}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {certificates.map((certificate) => {
                const status = getCertificateStatus(certificate.validFrom, certificate.validTo);
                const statusUi = getStatusPresentation(status, translate);
                const fileLabel = formatCertificateAttachmentLabel(
                  certificate.originalFilename,
                  translate("Attachment", "مرفق"),
                  48,
                );
                const fileBusy =
                  (openFileMutation.isPending && openFileMutation.variables?.id === certificate.id) ||
                  (downloadFileMutation.isPending && downloadFileMutation.variables?.id === certificate.id);

                return (
                  <Table.Tr key={certificate.id}>
                    <Table.Td className="whitespace-nowrap">
                      {formatDate(certificate.validFrom, locale)}
                      {" " + translate("to", "إلى") + " "}
                      {formatDate(certificate.validTo, locale)}
                    </Table.Td>
                    <Table.Td>
                      <Badge color={statusUi.color} variant="light" radius="sm">
                        {statusUi.label}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{certificate.requestNumber || <EmptyValue />}</Table.Td>
                    <Table.Td>
                      {certificate.issuedNumber || certificate.noticeDate ? (
                        <div className="flex flex-col gap-0.5">
                          {certificate.issuedNumber && <span>{certificate.issuedNumber}</span>}
                          {certificate.noticeDate && (
                            <span className="text-xs text-gray-500">{formatDate(certificate.noticeDate, locale)}</span>
                          )}
                        </div>
                      ) : (
                        <EmptyValue />
                      )}
                    </Table.Td>
                    <Table.Td>
                      {certificate.filename ? (
                        <Menu offset={8} withinPortal withArrow>
                          <Menu.Target>
                            <Button
                              variant="light"
                              color="haze"
                              size="compact-sm"
                              radius="md"
                              loading={fileBusy}
                              leftSection={<FileText size={14} />}
                              rightSection={<ChevronDown size={14} />}
                              className="max-w-80 min-w-56 justify-between"
                              title={
                                certificate.originalFilename
                                  ? repairUtf8MojibakeFilename(certificate.originalFilename)
                                  : fileLabel
                              }
                            >
                              <span className="truncate">{fileLabel}</span>
                            </Button>
                          </Menu.Target>
                          <Menu.Dropdown>
                            <Menu.Item
                              leftSection={<ExternalLink size={14} />}
                              onClick={() => openFileMutation.mutate(certificate)}
                            >
                              {translate("Open in new tab", "فتح في تبويب جديد")}
                            </Menu.Item>
                            <Menu.Item
                              leftSection={<Download size={14} />}
                              onClick={() => downloadFileMutation.mutate(certificate)}
                            >
                              {translate("Download the file", "تنزيل الملف")}
                            </Menu.Item>
                          </Menu.Dropdown>
                        </Menu>
                      ) : (
                        <EmptyValue />
                      )}
                    </Table.Td>
                    {showRowActions && (
                      <Table.Td>
                        <div className="flex justify-end">
                          <Menu offset={8} withinPortal withArrow>
                            <Menu.Target>
                              <Button variant="subtle" size="xs" color="gray" px="xs" radius="md">
                                <Ellipsis size={16} />
                              </Button>
                            </Menu.Target>
                            <Menu.Dropdown>
                              {canUpdate && (
                                <Menu.Item leftSection={<Pencil size={14} />} onClick={() => handleOpenEdit(certificate)}>
                                  {translate("Edit", "تعديل")}
                                </Menu.Item>
                              )}
                              {canDelete && (
                                <Menu.Item
                                  color="clay"
                                  leftSection={<Trash2 size={14} />}
                                  onClick={() => handleOpenDelete(certificate)}
                                >
                                  {translate("Delete", "حذف")}
                                </Menu.Item>
                              )}
                            </Menu.Dropdown>
                          </Menu>
                        </div>
                      </Table.Td>
                    )}
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </section>
  );
}
