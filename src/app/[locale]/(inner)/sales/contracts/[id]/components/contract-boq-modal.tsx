"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, NumberInput, SegmentedControl, Table } from "@mantine/core";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import ProtectedLink from "@/components/ui/protected-link";
import EmptySection from "@/components/ui/sections/empty";
import LoadingSection from "@/components/ui/sections/loading";
import usePrivateRequest from "@/hooks/use-private-request";
import contractsApi from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { getContractBoqSkipReasonLabel } from "@/lib/constants/enums/derived/contract-boq-skip-reasons";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import {
  getProductBomStatusBadgeColor,
  getProductBomStatusLabel,
  PRODUCT_BOM_STATUSES,
} from "@/lib/constants/enums/product-bom-status";
import { getProductionSubDepartmentLabel } from "@/lib/constants/enums/production-sub-departments";
import { staleTimes } from "@/lib/constants/stale-times";
import { UNCATEGORIZED_ID } from "@/lib/helpers/bom-display";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ContractDetailed, ContractProductItem } from "@/types/contract";
import type { ContractBoq, ContractBoqItem, ContractBoqLine } from "@/types/contract-boq";
import { partitionContractItemsByKind } from "../../helpers";

type BoqView = "department" | "total";

function isBomReady(item: ContractProductItem) {
  return item.productDimension.bomStatus === PRODUCT_BOM_STATUSES.READY;
}

export default function ContractBoqModal({
  opened,
  onClose,
  contract,
}: {
  opened: boolean;
  onClose: () => void;
  contract: ContractDetailed;
}) {
  const { translate } = useI18n();

  return (
    <Modal opened={opened} onClose={onClose} title={translate("Generate BOQ", "توليد جدول الكميات")} size="xl">
      {/* The modal unmounts its content on close, which resets the entered quantities. */}
      <ContractBoqContent contract={contract} onClose={onClose} />
    </Modal>
  );
}

function ContractBoqContent({ contract, onClose }: { contract: ContractDetailed; onClose: () => void }) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const [quantities, setQuantities] = useState<Record<string, number | string>>({});
  const [submitted, setSubmitted] = useState<ContractBoqItem[] | null>(null);
  const [view, setView] = useState<BoqView>("department");

  // Keep the numbering used on the contract page, where cancelled lines still take a number.
  const lines = useMemo(
    () =>
      partitionContractItemsByKind(contract.items)
        .productItems.map((item, index) => ({ item, number: index + 1 }))
        .filter(({ item }) => !item.cancelledAt),
    [contract.items],
  );
  const unavailableCount = lines.filter(({ item }) => !isBomReady(item)).length;
  const selection = lines.flatMap(({ item }): ContractBoqItem[] => {
    const quantity = Number(quantities[item.id] ?? 0);
    return isBomReady(item) && Number.isSafeInteger(quantity) && quantity > 0
      ? [{ contractItemId: item.id, quantity }]
      : [];
  });

  const boqQuery = useQuery({
    queryKey: queryKeys.contracts.boq(contract.id, submitted ?? []),
    queryFn: ({ signal }) =>
      contractsApi.getBoq({ privateRequest, id: contract.id, items: submitted ?? [], signal }),
    enabled: submitted !== null,
    staleTime: staleTimes.contracts,
  });

  if (submitted) {
    return (
      <div className="flex flex-col gap-3">
        {boqQuery.isFetching ? (
          <LoadingSection message={translate("Generating BOQ...", "جاري توليد جدول الكميات...")} />
        ) : boqQuery.error ? (
          <ErrorAlert error={getErrorMessage(locale, boqQuery.error)} />
        ) : boqQuery.data ? (
          <BoqResult boq={boqQuery.data} lineCount={submitted.length} view={view} onViewChange={setView} />
        ) : null}

        <div className="flex gap-2">
          <Button variant="light" color="dark" radius="md" fullWidth onClick={() => setSubmitted(null)}>
            {translate("Edit quantities", "تعديل الكميات")}
          </Button>
          {boqQuery.error && !boqQuery.isFetching ? (
            <Button color="haze" radius="md" fullWidth onClick={() => void boqQuery.refetch()}>
              {translate("Try again", "حاول مرة أخرى")}
            </Button>
          ) : (
            <Button color="haze" radius="md" fullWidth onClick={onClose}>
              {translate("Close", "إغلاق")}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (selection.length > 0) setSubmitted(selection);
      }}
    >
      <p className="text-sm text-gray-600">
        {translate(
          "Enter a quantity for each product line to include. Lines left empty are not included.",
          "أدخل الكمية لكل بند منتج تريد تضمينه. البنود المتروكة فارغة لن تُضمَّن.",
        )}
      </p>

      {unavailableCount > 0 ? (
        <p className="bg-ochre-50 text-ochre-700 rounded-lg px-3 py-2 text-sm">
          {translate(
            `${unavailableCount} of ${lines.length} lines are unavailable because their BOM is not ready.`,
            `${unavailableCount} من ${lines.length} بنود غير متاحة لأن قائمة المواد الخاصة بها غير جاهزة.`,
          )}
        </p>
      ) : null}

      {lines.length === 0 ? (
        <EmptySection
          message={translate("No active product lines on this contract review", "لا توجد بنود منتجات نشطة في مراجعة العقد هذه")}
        />
      ) : (
        <ul className="max-h-[55vh] divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200">
          {lines.map(({ item, number }) => {
            const ready = isBomReady(item);
            const { bomStatus } = item.productDimension;
            const lineTitle = item.title?.trim();
            return (
              <li
                key={item.id}
                className={`flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${ready ? "" : "bg-gray-50"}`}
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-xs font-semibold text-gray-500 tabular-nums">{number}.</span>
                    <span className={`font-medium ${ready ? "text-gray-900" : "text-gray-500"}`}>
                      {item.product.title}
                    </span>
                    <span className="font-mono text-xs text-gray-500">{item.product.code}</span>
                    {bomStatus ? (
                      <Badge size="sm" variant="light" color={getProductBomStatusBadgeColor(bomStatus)} radius="md">
                        {getProductBomStatusLabel(bomStatus, locale)}
                      </Badge>
                    ) : null}
                  </div>
                  {lineTitle && lineTitle !== item.product.title ? (
                    <p className="text-xs leading-relaxed text-gray-500">{lineTitle}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span>{formatDimensionLabel(item.productDimension, translation.productDimensionUnit)}</span>
                    <span className="tabular-nums">
                      {translate(`Contract quantity: ${item.quantity}`, `كمية العقد: ${item.quantity}`)}
                    </span>
                  </div>
                  {ready ? null : (
                    <p className="text-xs text-gray-500">
                      {translate(
                        "Available once the BOM for this dimension is ready.",
                        "يتاح هذا البند عندما تصبح قائمة مواد هذا المقاس جاهزة.",
                      )}
                    </p>
                  )}
                </div>
                <NumberInput
                  className="w-full shrink-0 sm:w-36"
                  value={ready ? (quantities[item.id] ?? "") : ""}
                  onChange={(value) => setQuantities((current) => ({ ...current, [item.id]: value }))}
                  placeholder={translate("Enter quantity", "أدخل الكمية")}
                  aria-label={translate(`Quantity for ${item.product.title}`, `الكمية من ${item.product.title}`)}
                  disabled={!ready}
                  min={0}
                  allowDecimal={false}
                  allowNegative={false}
                  hideControls
                  radius="md"
                />
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex gap-2">
        <Button type="button" variant="light" color="dark" radius="md" fullWidth onClick={onClose}>
          {translation.cancel}
        </Button>
        <Button type="submit" color="haze" radius="md" fullWidth disabled={selection.length === 0}>
          {selection.length > 0
            ? translate(`Generate BOQ (${selection.length})`, `توليد جدول الكميات (${selection.length})`)
            : translate("Generate BOQ", "توليد جدول الكميات")}
        </Button>
      </div>
    </form>
  );
}

function BoqResult({
  boq,
  lineCount,
  view,
  onViewChange,
}: {
  boq: ContractBoq;
  lineCount: number;
  view: BoqView;
  onViewChange: (view: BoqView) => void;
}) {
  const { locale, translate } = useI18n();

  return (
    <>
      {boq.skipped.length > 0 ? (
        <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
          <p className="mb-1 font-medium text-gray-700">{translate("Not included", "غير مضمَّن")}</p>
          <ul className="flex flex-col gap-0.5">
            {boq.skipped.map((line) => (
              <li key={line.contractItemId}>
                <span className="font-mono">{line.productCode}</span> · {line.title}:{" "}
                {getContractBoqSkipReasonLabel(line.reason, locale)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {boq.totals.length === 0 ? (
        <EmptySection
          message={translate("No materials found for the selected lines", "لا توجد مواد للبنود المختارة")}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SegmentedControl
              radius="md"
              value={view}
              onChange={(value) => onViewChange(value as BoqView)}
              data={[
                { value: "department", label: translate("By department", "حسب القسم") },
                { value: "total", label: translate("Total", "الإجمالي") },
              ]}
            />
            <span className="text-xs text-gray-500 tabular-nums">
              {translate(
                `${boq.totals.length} materials from ${lineCount} lines`,
                `${boq.totals.length} مادة من ${lineCount} بند`,
              )}
            </span>
          </div>

          <div className="flex max-h-[55vh] flex-col gap-5 overflow-y-auto">
            {view === "total" ? (
              <BoqTable lines={boq.totals} />
            ) : (
              boq.groups.map((group) => (
                <section key={group.department ?? UNCATEGORIZED_ID} className="flex shrink-0 flex-col gap-2">
                  <h5 className="px-0.5 text-sm font-semibold text-gray-800">
                    {group.department
                      ? getProductionSubDepartmentLabel(group.department, locale)
                      : translate("Uncategorized", "غير مصنف")}
                  </h5>
                  <BoqTable lines={group.lines} />
                </section>
              ))
            )}
          </div>
        </>
      )}
    </>
  );
}

function BoqTable({ lines }: { lines: ContractBoqLine[] }) {
  const { locale, translate } = useI18n();

  return (
    <div className="shrink-0 overflow-x-auto rounded-xl border border-gray-200">
      <Table className="w-full min-w-120 table-fixed" highlightOnHover verticalSpacing="xs">
        <Table.Thead className="bg-gray-50">
          <Table.Tr>
            <Table.Th w="20%">{translate("Material Code", "كود")}</Table.Th>
            <Table.Th w="46%">{translate("Material Name", "الصنف")}</Table.Th>
            <Table.Th w="16%">{translate("Unit", "الوحدة")}</Table.Th>
            <Table.Th w="18%">{translate("Quantity", "الكمية")}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {lines.map((line) => (
            <Table.Tr key={line.materialCode} className="text-gray-600">
              <Table.Td>
                <ProtectedLink
                  permission={PERMISSIONS.READ_MATERIALS}
                  href={`/warehouse/materials/${line.materialCode}`}
                  className="font-mono text-xs break-all text-gray-500 hover:underline"
                >
                  {line.materialCode}
                </ProtectedLink>
              </Table.Td>
              <Table.Td className="font-medium text-gray-800">{line.materialTitle}</Table.Td>
              <Table.Td>{getMaterialUnitLabel(line.unitOfMeasurement, locale)}</Table.Td>
              <Table.Td className="tabular-nums">{formatQuantity(line.quantity)}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}
