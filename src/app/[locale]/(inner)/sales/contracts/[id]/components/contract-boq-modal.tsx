"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  CloseButton,
  NumberInput,
  SegmentedControl,
  Table,
  TextInput,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { ChevronDown, ChevronUp, Maximize2, Minimize2, Printer, Search } from "lucide-react";
import type { ContractBoqSelectedLine, ContractBoqView } from "@/components/documents/sales/contract-boq-print-document";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import ProtectedLink from "@/components/ui/protected-link";
import EmptySection from "@/components/ui/sections/empty";
import LoadingSection from "@/components/ui/sections/loading";
import NoResultsSection from "@/components/ui/sections/no-results";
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
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import { useI18n } from "@/lib/i18n/hooks";
import type { ContractDetailed, ContractProductItem } from "@/types/contract";
import type { ContractBoq, ContractBoqItem, ContractBoqLine } from "@/types/contract-boq";
import { matchContractItemSearch, partitionContractItemsByKind } from "../../helpers";
import PrintContractBoqModal from "./print-contract-boq-modal";

function isBomReady(item: ContractProductItem) {
  return item.productDimension.bomStatus === PRODUCT_BOM_STATUSES.READY;
}

function layoutClassName(fullScreen: boolean) {
  return fullScreen ? "flex min-h-0 flex-1 flex-col gap-3" : "flex flex-col gap-3";
}

function scrollClassName(fullScreen: boolean) {
  return fullScreen ? "min-h-0 flex-1 overflow-y-auto" : "max-h-[55vh] overflow-y-auto";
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
  const [fullScreen, { toggle: toggleFullScreen }] = useDisclosure(false);
  const [printOpened, { open: openPrint, close: closePrint }] = useDisclosure(false);
  // The content owns the generated BOQ, so it portals its print button into this header slot.
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);
  const toggleLabel = fullScreen
    ? translate("Exit full screen", "الخروج من ملء الشاشة")
    : translate("Full screen", "ملء الشاشة");

  return (
    <Modal
      opened={opened}
      onClose={() => {
        closePrint();
        onClose();
      }}
      closeOnEscape={!printOpened}
      title={translate("Generate BOQ", "توليد جدول الكميات")}
      size="xl"
      fullScreen={fullScreen}
      headerAction={
        <div className="flex shrink-0 items-center gap-2">
          <div ref={setHeaderSlot} className="contents" />
          <ActionIcon
            variant="light"
            color="dark"
            radius="md"
            size="lg"
            title={toggleLabel}
            aria-label={toggleLabel}
            onClick={toggleFullScreen}
          >
            {fullScreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </ActionIcon>
        </div>
      }
    >
      {/* The modal unmounts its content on close, which resets the entered quantities. */}
      <ContractBoqContent
        contract={contract}
        onClose={onClose}
        fullScreen={fullScreen}
        headerSlot={headerSlot}
        printOpened={printOpened}
        onOpenPrint={openPrint}
        onClosePrint={closePrint}
      />
    </Modal>
  );
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const { translate } = useI18n();

  return (
    <TextInput
      className="shrink-0"
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
      onKeyDown={(event) => {
        // Enter in the search field should not submit the form.
        if (event.key === "Enter") event.preventDefault();
      }}
      placeholder={placeholder}
      aria-label={placeholder}
      leftSection={<Search size={16} />}
      rightSection={
        value ? (
          <CloseButton size="sm" onClick={() => onChange("")} aria-label={translate("Clear search", "مسح البحث")} />
        ) : null
      }
      radius="md"
    />
  );
}

function NoSearchResults({ keyword, onClear }: { keyword: string; onClear: () => void }) {
  const { translate } = useI18n();
  return (
    <NoResultsSection
      keyword={keyword.trim()}
      className="p-6"
      button={{ text: translate("Clear search", "مسح البحث"), onClick: onClear }}
    />
  );
}

function ContractBoqContent({
  contract,
  onClose,
  fullScreen,
  headerSlot,
  printOpened,
  onOpenPrint,
  onClosePrint,
}: {
  contract: ContractDetailed;
  onClose: () => void;
  fullScreen: boolean;
  headerSlot: HTMLDivElement | null;
  printOpened: boolean;
  onOpenPrint: () => void;
  onClosePrint: () => void;
}) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const [quantities, setQuantities] = useState<Record<string, number | string>>({});
  const [search, setSearch] = useState("");
  const [readyOnly, setReadyOnly] = useState(false);
  const [submitted, setSubmitted] = useState<ContractBoqItem[] | null>(null);
  const [view, setView] = useState<ContractBoqView>("department");

  // Keep the numbering used on the contract page, where cancelled lines still take a number.
  const lines = useMemo(
    () =>
      partitionContractItemsByKind(contract.items)
        .productItems.map((item, index) => ({ item, number: index + 1 }))
        .filter(({ item }) => !item.cancelledAt),
    [contract.items],
  );
  const normalizedQuery = normalizeSearchText(search);
  const visibleLines = useMemo(
    () => lines.filter(({ item }) => (!readyOnly || isBomReady(item)) && matchContractItemSearch(item, normalizedQuery)),
    [lines, normalizedQuery, readyOnly],
  );
  const unavailableCount = lines.filter(({ item }) => !isBomReady(item)).length;
  // Built from every line so quantities hidden by search or the ready-only filter are still included.
  const selection = lines.flatMap(({ item }): ContractBoqItem[] => {
    const quantity = Number(quantities[item.id] ?? 0);
    return isBomReady(item) && Number.isSafeInteger(quantity) && quantity > 0 && quantity <= item.quantity
      ? [{ contractItemId: item.id, quantity }]
      : [];
  });

  const boqQuery = useQuery({
    queryKey: queryKeys.contracts.boq(contract.id, submitted ?? []),
    queryFn: ({ signal }) => contractsApi.getBoq({ privateRequest, id: contract.id, items: submitted ?? [], signal }),
    enabled: submitted !== null,
    staleTime: staleTimes.contracts,
  });

  if (submitted) {
    const quantityById = new Map(submitted.map((line) => [line.contractItemId, line.quantity]));
    const selectedLines = lines.flatMap((line): ContractBoqSelectedLine[] => {
      const quantity = quantityById.get(line.item.id);
      return quantity ? [{ ...line, quantity }] : [];
    });
    const boq = boqQuery.isFetching || boqQuery.error ? undefined : boqQuery.data;
    const printableBoq = boq && boq.totals.length > 0 ? boq : undefined;
    const printLabel = translate("Print", "طباعة");

    return (
      <div className={layoutClassName(fullScreen)}>
        {printableBoq ? (
          <>
            {headerSlot
              ? createPortal(
                  <ActionIcon
                    variant="light"
                    color="dark"
                    radius="md"
                    size="lg"
                    title={printLabel}
                    aria-label={printLabel}
                    onClick={onOpenPrint}
                  >
                    <Printer size={16} />
                  </ActionIcon>,
                  headerSlot,
                )
              : null}
            {/* Uses the unfiltered BOQ; only the print options narrow what is printed. */}
            <PrintContractBoqModal
              opened={printOpened}
              onClose={onClosePrint}
              contract={contract}
              boq={printableBoq}
              selectedLines={selectedLines}
              defaultView={view}
            />
          </>
        ) : null}

        {boqQuery.isFetching ? (
          <LoadingSection message={translate("Generating BOQ...", "جاري توليد جدول الكميات...")} />
        ) : boqQuery.error ? (
          <ErrorAlert error={getErrorMessage(locale, boqQuery.error)} />
        ) : boq ? (
          <BoqResult boq={boq} selectedLines={selectedLines} view={view} onViewChange={setView} fullScreen={fullScreen} />
        ) : null}

        <div className="flex shrink-0 gap-2">
          <Button
            variant="light"
            color="dark"
            radius="md"
            fullWidth
            onClick={() => {
              onClosePrint();
              setSubmitted(null);
            }}
          >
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
      className={layoutClassName(fullScreen)}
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

      {unavailableCount > 0 && !readyOnly ? (
        <p className="bg-ochre-50 text-ochre-700 rounded-lg px-3 py-2 text-sm">
          {translate(
            `${unavailableCount} of ${lines.length} lines are unavailable because their BOM is not ready.`,
            `${unavailableCount} من ${lines.length} بنود غير متاحة لأن قائمة المواد الخاصة بها غير جاهزة.`,
          )}
        </p>
      ) : null}

      {lines.length > 0 ? (
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={translate("Search by name, code, or serial number", "ابحث بالاسم أو الكود أو الرقم المسلسل")}
            />
          </div>
          <Checkbox
            className="shrink-0"
            checked={readyOnly}
            onChange={(event) => setReadyOnly(event.currentTarget.checked)}
            label={translate("Ready BOMs only", "قوائم المواد الجاهزة فقط")}
            radius="md"
          />
        </div>
      ) : null}

      {lines.length === 0 ? (
        <EmptySection
          message={translate(
            "No active product lines on this contract review",
            "لا توجد بنود منتجات نشطة في مراجعة العقد هذه",
          )}
        />
      ) : visibleLines.length === 0 ? (
        search.trim() ? (
          <NoSearchResults keyword={search} onClear={() => setSearch("")} />
        ) : (
          <EmptySection message={translate("No lines with a ready BOM", "لا توجد بنود بقائمة مواد جاهزة")} />
        )
      ) : (
        <ul className={`${scrollClassName(fullScreen)} divide-y divide-gray-300 rounded-xl border border-gray-200`}>
          {visibleLines.map(({ item, number }) => {
            const ready = isBomReady(item);
            const { bomStatus } = item.productDimension;
            const lineTitle = item.title?.trim();
            return (
              <li key={item.id} className={`flex flex-col gap-1 px-3 py-2.5 ${ready ? "" : "bg-gray-50"}`}>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-xs font-semibold text-gray-500 tabular-nums">{number}.</span>
                  <span className={`font-medium ${ready ? "text-gray-900" : "text-gray-500"}`}>{item.product.title}</span>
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
                {ready ? (
                  <NumberInput
                    className="mt-1 w-full sm:w-40"
                    value={quantities[item.id] ?? ""}
                    onChange={(value) => setQuantities((current) => ({ ...current, [item.id]: value }))}
                    placeholder={translate("Enter quantity", "أدخل الكمية")}
                    aria-label={translate(`Quantity for ${item.product.title}`, `الكمية من ${item.product.title}`)}
                    min={0}
                    max={item.quantity}
                    clampBehavior="strict"
                    allowDecimal={false}
                    allowNegative={false}
                    hideControls
                    radius="md"
                  />
                ) : (
                  <p className="text-xs text-gray-500">
                    {translate(
                      "Available once the BOM for this dimension is ready.",
                      "يتاح هذا البند عندما تصبح قائمة مواد هذا المقاس جاهزة.",
                    )}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex shrink-0 gap-2">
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

function SelectedLinesSummary({ lines }: { lines: ContractBoqSelectedLine[] }) {
  const { translate, translation } = useI18n();
  const [expanded, { toggle }] = useDisclosure(true);
  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <section className="shrink-0 overflow-hidden rounded-xl border border-gray-200">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={expanded}
        className="flex w-full cursor-pointer items-center justify-between gap-2 bg-gray-50 px-3 py-2 text-start text-sm font-medium text-gray-800 hover:bg-gray-100"
      >
        <span>{translate(`Selected products (${lines.length})`, `المنتجات المختارة (${lines.length})`)}</span>
        <span className="flex items-center gap-2 text-xs font-normal text-gray-500 tabular-nums">
          {translate(`Total quantity: ${totalQuantity}`, `إجمالي الكمية: ${totalQuantity}`)}
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </span>
      </button>
      {expanded ? (
        <ul className="max-h-36 divide-y divide-gray-200 overflow-y-auto border-t border-gray-200">
          {lines.map(({ item, number, quantity }) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-gray-500">
                <span className="font-semibold tabular-nums">{number}.</span>
                <span className="font-medium text-gray-800">{item.product.title}</span>
                <span className="font-mono">{item.product.code}</span>
                <span>{formatDimensionLabel(item.productDimension, translation.productDimensionUnit)}</span>
              </div>
              <span className="shrink-0 font-semibold text-gray-900 tabular-nums">
                {translate(`Qty: ${quantity}`, `الكمية: ${quantity}`)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function BoqResult({
  boq,
  selectedLines,
  view,
  onViewChange,
  fullScreen,
}: {
  boq: ContractBoq;
  selectedLines: ContractBoqSelectedLine[];
  view: ContractBoqView;
  onViewChange: (view: ContractBoqView) => void;
  fullScreen: boolean;
}) {
  const { locale, translate } = useI18n();
  const [search, setSearch] = useState("");
  const normalizedQuery = normalizeSearchText(search);

  const { totals, groups } = useMemo(() => {
    if (!normalizedQuery) return boq;
    const matches = (line: ContractBoqLine) =>
      normalizeSearchText(line.materialCode).includes(normalizedQuery) ||
      normalizeSearchText(line.materialTitle).includes(normalizedQuery);
    return {
      totals: boq.totals.filter(matches),
      groups: boq.groups
        .map((group) => ({ ...group, lines: group.lines.filter(matches) }))
        .filter((group) => group.lines.length > 0),
    };
  }, [boq, normalizedQuery]);

  return (
    <>
      <SelectedLinesSummary lines={selectedLines} />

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
        <EmptySection message={translate("No materials found for the selected lines", "لا توجد مواد للبنود المختارة")} />
      ) : (
        <>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <SegmentedControl
              radius="md"
              value={view}
              onChange={(value) => onViewChange(value as ContractBoqView)}
              data={[
                { value: "department", label: translate("By department", "حسب القسم") },
                { value: "total", label: translate("Total", "الإجمالي") },
              ]}
            />
            <span className="text-xs text-gray-500 tabular-nums">
              {translate(
                `${boq.totals.length} materials from ${selectedLines.length} lines`,
                `${boq.totals.length} مادة من ${selectedLines.length} بند`,
              )}
            </span>
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={translate("Search materials by name or code", "ابحث في المواد بالاسم أو الكود")}
          />

          {totals.length === 0 ? (
            <NoSearchResults keyword={search} onClear={() => setSearch("")} />
          ) : (
            <div className={`flex flex-col gap-5 ${fullScreen ? scrollClassName(true) : "max-h-[45vh] overflow-y-auto"}`}>
              {view === "total" ? (
                <BoqTable lines={totals} />
              ) : (
                groups.map((group) => (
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
          )}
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
