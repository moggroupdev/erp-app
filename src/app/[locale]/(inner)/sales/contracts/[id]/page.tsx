"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDisclosure } from "@mantine/hooks";
import { Button, Checkbox, CloseButton, Menu, Table, Tabs, Textarea, TextInput } from "@mantine/core";
import { ArrowLeft, Ban, Pencil, Plus, Search, Table2 } from "lucide-react";
import ActionsMenu from "@/components/ui/actions-menu";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import NoResultsSection from "@/components/ui/sections/no-results";
import RefetchButton from "@/components/ui/refetch-button";
import PrintDocument from "@/components/ui/print-document";
import CopyButton from "@/components/ui/copy-button";
import ProtectedLink from "@/components/ui/protected-link";
import DeleteModal from "@/components/ui/delete-modal";
import { EmptyValue } from "@/components/ui/entity-details";
import ContractReviewPrintDocument from "@/components/documents/sales/contract-review-print-document";
import useDocumentTitle from "@/hooks/use-document-title";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import contractsApi from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getSalesLineKind,
  getSalesLineKindLabel,
  SALES_LINE_KINDS,
  type SalesLineKind,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type { ContractItem, ContractProductUnit } from "@/types/contract";
import { isOpenLegacyContract, matchContractItemSearch, partitionContractItemsByKind } from "../helpers";
import ContractBoqModal from "./components/contract-boq-modal";
import ContractDetails from "./components/contract-details";
import ContractReceptionsSection from "./components/contract-receptions-section";
import ContractReturnsSection from "./components/contract-returns-section";
import UpdateLegacyItemModal from "./components/update-legacy-item-modal";

const PAGE_TITLE = { en: "Contract Review Details", ar: "تفاصيل مراجعة العقد" };
const CONTRACT_TABS = ["items", "receptions", "returns"] as const;
type ContractTab = (typeof CONTRACT_TABS)[number];

function isContractTab(value: string | null): value is ContractTab {
  return CONTRACT_TABS.includes(value as ContractTab);
}

type UnitColumnKey =
  | "productionFinishedAt"
  | "receivedAt"
  | "deliveredAt"
  | "installedAt"
  | "customerReceivedAt"
  | "warrantyStartedAt"
  | "cancelledAt";

// Ordered by unit lifecycle; widths sum with the serial column to 100% when every column is visible.
const UNIT_COLUMNS: {
  key: UnitColumnKey;
  width: string;
  label: { en: string; ar: string };
}[] = [
  { key: "productionFinishedAt", width: "12%", label: { en: "Production end", ar: "انتهاء الإنتاج" } },
  { key: "receivedAt", width: "12%", label: { en: "Received from supplier", ar: "استلام من المورد" } },
  { key: "deliveredAt", width: "12%", label: { en: "Delivered to site", ar: "التشوين بالموقع" } },
  { key: "installedAt", width: "12%", label: { en: "Installed", ar: "التركيب" } },
  { key: "customerReceivedAt", width: "12%", label: { en: "Received by customer", ar: "استلام العميل" } },
  { key: "warrantyStartedAt", width: "12%", label: { en: "Warranty start", ar: "بداية الضمان" } },
  { key: "cancelledAt", width: "12%", label: { en: "Cancelled", ar: "الإلغاء" } },
];

function unitHasValue(unit: ContractProductUnit, key: UnitColumnKey) {
  const value = unit[key];
  return typeof value === "string" ? value.trim().length > 0 : !!value;
}

function visibleUnitColumns(units: ContractProductUnit[]) {
  return UNIT_COLUMNS.filter((column) => units.some((unit) => unitHasValue(unit, column.key)));
}

function UnitDate({ value, locale }: { value: string | null; locale: Locale }) {
  if (!value) return <EmptyValue />;
  return <>{formatDateAndTime(value, locale)}</>;
}

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const href = useLocaleHref();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const canUpdateLegacyContract = useHasPermission(PERMISSIONS.UPDATE_LEGACY_CONTRACT);
  const canUpdateLegacyContractItem = useHasPermission(PERMISSIONS.UPDATE_LEGACY_CONTRACT_ITEM);
  const canCancelContract = useHasPermission(PERMISSIONS.CANCEL_CONTRACT);
  const hasBoqPermission = useHasPermission(PERMISSIONS.READ_CONTRACT_BOQ);
  const canReadReceptions = useHasPermission(PERMISSIONS.READ_CUSTOMER_RECEPTIONS);
  const canAddReception = useHasPermission(PERMISSIONS.ADD_CUSTOMER_RECEPTION);
  const canReadReturns = useHasPermission(PERMISSIONS.READ_CUSTOMER_RETURNS);
  const canAddReturn = useHasPermission(PERMISSIONS.ADD_CUSTOMER_RETURN);
  const { id } = useParams<{ id: string }>();
  const privateRequest = usePrivateRequest();
  const [cancelOpened, { open: openCancel, close: closeCancelModal }] = useDisclosure(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancelUnitsAndPlans, setCancelUnitsAndPlans] = useState(false);
  const [itemToUpdate, setItemToUpdate] = useState<ContractItem | null>(null);
  const [itemModalOpened, { open: openItemModal, close: closeItemModal }] = useDisclosure(false);
  const [boqOpened, { open: openBoq, close: closeBoq }] = useDisclosure(false);

  const {
    data: contract,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.contracts.detail(id),
    queryFn: ({ signal }) => contractsApi.get({ privateRequest, id, signal }),
    staleTime: staleTimes.contracts,
  });

  const requestedTab = searchParams.get("tab");
  const activeTab: ContractTab = useMemo(() => {
    if (requestedTab === "receptions" && canReadReceptions) return "receptions";
    if (requestedTab === "returns" && canReadReturns) return "returns";
    return "items";
  }, [canReadReceptions, canReadReturns, requestedTab]);

  useEffect(() => {
    if (!requestedTab) return;
    if (
      isContractTab(requestedTab) &&
      !(requestedTab === "receptions" && !canReadReceptions) &&
      !(requestedTab === "returns" && !canReadReturns)
    ) {
      if (requestedTab === "items") {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("tab");
        router.replace(`?${params.toString()}`, { scroll: false });
      }
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.delete("tab");
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [canReadReceptions, canReadReturns, requestedTab, router, searchParams]);

  function setTab(tab: ContractTab) {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "items") params.delete("tab");
    else params.set("tab", tab);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  function handleRetry() {
    refetch();
    if (canReadReceptions) {
      queryClient.invalidateQueries({ queryKey: queryKeys.customerReceptions.lists() });
    }
    if (canReadReturns) {
      queryClient.invalidateQueries({ queryKey: queryKeys.customerReturns.lists() });
    }
  }

  useEffect(() => {
    if (!cancelOpened) {
      setCancellationReason("");
      setCancelUnitsAndPlans(false);
    }
  }, [cancelOpened]);

  const cancelMutation = useMutation({
    mutationFn: () =>
      contractsApi.cancel({
        privateRequest,
        id,
        dto: {
          cancellationReason: cancellationReason.trim(),
          cancelUnitsAndPlans,
        },
      }),
    onSuccess: async () => {
      closeCancelModal();
      await queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
    },
  });

  const canSubmitCancel = cancellationReason.trim().length > 0;
  const isOpenContract = !!contract && !contract.cancelledAt && !contract.completedAt;
  const canEditLegacyContract = !!contract && canUpdateLegacyContract && isOpenLegacyContract(contract);
  const canEditLegacyContractItem = !!contract && canUpdateLegacyContractItem && isOpenLegacyContract(contract);
  const canCreateReception = !!contract && canAddReception && !contract.cancelledAt;
  const canCreateReturn = !!contract && canAddReturn;
  const canCancelOpenContract = isOpenContract && canCancelContract;
  const hasWorkflowActions = canEditLegacyContract || canCreateReception || canCreateReturn;
  const canGenerateBoq =
    hasBoqPermission &&
    !!contract &&
    !contract.cancelledAt &&
    contract.items.some((item) => item.itemType === LINE_ITEM_TYPES.PRODUCT && !item.cancelledAt);

  useDocumentTitle(
    contract
      ? translate(`${PAGE_TITLE.en} ${contract.code}`, `${PAGE_TITLE.ar} ${contract.code}`)
      : translate(PAGE_TITLE.en, PAGE_TITLE.ar),
    "dashboard",
  );

  return (
    <div className="flex min-h-full flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            className="inline-flex! size-10! shrink-0 items-center justify-center p-0! max-sm:size-[34px]! max-sm:[&_svg]:size-4!"
            onClick={() => router.back()}
            title={translation.back}
            variant="light"
            color="dark"
            radius={20}
            p={0}
          >
            <ArrowLeft size={18} style={{ transform: `rotateY(${translate("0", "180deg")})` }} />
          </Button>
          <h1 className="min-w-0 text-lg! sm:text-2xl!">{translate(PAGE_TITLE.en, PAGE_TITLE.ar)}</h1>
        </div>
        <div className="flex items-center gap-3">
          <RefetchButton isFetching={isFetching} onRefetch={handleRetry} />
          <ActionsMenu>
            {contract && (
              <PrintDocument
                title={translate(
                  `${PAGE_TITLE.en} - ${contract.code} - Items`,
                  `${PAGE_TITLE.ar} - ${contract.code} - البنود`,
                )}
                buttonLabel={translate("Print contract review", "طباعة مراجعة العقد")}
                buttonType="menu"
                paperWidth={210}
                paperHeight={297}
                paperMarginX={12}
                paperMarginTop={12}
                paperMarginBottom={14}
              >
                <ContractReviewPrintDocument contract={contract} variant="items" />
              </PrintDocument>
            )}
            {contract && (
              <PrintDocument
                title={translate(
                  `${PAGE_TITLE.en} - ${contract.code} - Items with units`,
                  `${PAGE_TITLE.ar} - ${contract.code} - البنود مع الوحدات`,
                )}
                buttonLabel={translate("Print detailed with units", "طباعة تفصيلي بالوحدات")}
                buttonType="menu"
                paperWidth={210}
                paperHeight={297}
                paperMarginX={12}
                paperMarginTop={12}
                paperMarginBottom={14}
              >
                <ContractReviewPrintDocument contract={contract} variant="units" />
              </PrintDocument>
            )}
            {canGenerateBoq && (
              <Menu.Item leftSection={<Table2 size={14} />} onClick={openBoq}>
                {translate("Generate BOQ", "توليد جدول الكميات")}
              </Menu.Item>
            )}
            {contract && (hasWorkflowActions || canCancelOpenContract) && <Menu.Divider />}
            {canEditLegacyContract && contract && (
              <Menu.Item
                component={Link}
                href={href(`/sales/contracts/legacy/${contract.id}/edit`)}
                leftSection={<Pencil size={14} />}
              >
                {translate("Edit legacy contract review", "تعديل مراجعة العقد المرحلية")}
              </Menu.Item>
            )}
            {canCreateReception && contract && (
              <Menu.Item
                component={Link}
                href={href(`/fulfillment/receptions/create?contractId=${contract.id}`)}
                leftSection={<Plus size={14} />}
              >
                {translate("Create reception voucher", "إنشاء سند استلام")}
              </Menu.Item>
            )}
            {canCreateReturn && contract && (
              <Menu.Item
                component={Link}
                href={href(`/fulfillment/returns/create?contractId=${contract.id}`)}
                leftSection={<Plus size={14} />}
              >
                {translate("Create return voucher", "إنشاء سند ارتجاع")}
              </Menu.Item>
            )}
            {canCancelOpenContract && hasWorkflowActions && <Menu.Divider />}
            {canCancelOpenContract && (
              <Menu.Item color="clay" leftSection={<Ban size={14} />} onClick={openCancel}>
                {translate("Cancel contract review", "إلغاء مراجعة العقد")}
              </Menu.Item>
            )}
          </ActionsMenu>
        </div>
      </header>

      {isFetching ? (
        <LoadingSection message={translate("Loading contract review...", "جاري تحميل مراجعة العقد...")} />
      ) : error ? (
        <ErrorSection
          errorTitle={translate("Error loading contract review", "خطأ في تحميل مراجعة العقد")}
          errorMessage={getErrorMessage(locale, error)}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: handleRetry }}
        />
      ) : (
        contract && (
          <div className="flex flex-col gap-4">
            <ContractDetails contract={contract} />

            <Tabs
              value={activeTab}
              onChange={(value) => value && setTab(value as ContractTab)}
              color="haze"
              keepMounted={false}
            >
              <Tabs.List className="flex-nowrap overflow-x-auto">
                <Tabs.Tab value="items">{translate("Items", "البنود")}</Tabs.Tab>
                {canReadReceptions ? (
                  <Tabs.Tab value="receptions">{translate("Reception vouchers", "سندات الاستلام")}</Tabs.Tab>
                ) : null}
                {canReadReturns ? (
                  <Tabs.Tab value="returns">{translate("Return vouchers", "سندات الارتجاع")}</Tabs.Tab>
                ) : null}
              </Tabs.List>

              <Tabs.Panel value="items" pt="md">
                <section className="flex flex-col gap-3">
                  {contract.items.length === 0 ? (
                    <EmptySection
                      message={translate("No items on this contract review", "لا توجد بنود في مراجعة العقد هذه")}
                    />
                  ) : (
                    <ContractItemSections
                      items={contract.items}
                      locale={locale}
                      currency={translation.currency}
                      dimensionUnit={translation.productDimensionUnit}
                      canEditItems={canEditLegacyContractItem}
                      onEditItem={(next) => {
                        setItemToUpdate(next);
                        openItemModal();
                      }}
                    />
                  )}
                </section>
              </Tabs.Panel>

              {canReadReceptions ? (
                <Tabs.Panel value="receptions" pt="md">
                  <ContractReceptionsSection contractId={contract.id} />
                </Tabs.Panel>
              ) : null}

              {canReadReturns ? (
                <Tabs.Panel value="returns" pt="md">
                  <ContractReturnsSection contractId={contract.id} />
                </Tabs.Panel>
              ) : null}
            </Tabs>
          </div>
        )
      )}

      <DeleteModal
        opened={cancelOpened}
        onClose={() => {
          closeCancelModal();
          cancelMutation.reset();
        }}
        title={translate("Cancel this contract review?", "إلغاء مراجعة العقد؟")}
        subTitle={translate(
          "The review and its lines will be marked as cancelled. Other documents stay in place.",
          "سيتم تعيين مراجعة العقد وبنودها كملغاة. تبقى المستندات الأخرى كما هي.",
        )}
        action={() => {
          if (!canSubmitCancel) return;
          cancelMutation.mutate();
        }}
        loading={cancelMutation.isPending}
        disabled={!canSubmitCancel}
        error={cancelMutation.error ? getErrorMessage(locale, cancelMutation.error) : ""}
      >
        <Textarea
          label={translate("Cancellation reason", "سبب الإلغاء")}
          placeholder={translate("Enter the reason for cancellation", "أدخل سبب الإلغاء")}
          value={cancellationReason}
          onChange={(event) => setCancellationReason(event.currentTarget.value)}
          required
          minRows={3}
          radius="md"
          autosize
        />
        <Checkbox
          checked={cancelUnitsAndPlans}
          onChange={(event) => setCancelUnitsAndPlans(event.currentTarget.checked)}
          label={translate(
            "Also cancel product units and open production plan items",
            "إلغاء وحدات المنتج وبنود خطة الإنتاج المفتوحة أيضاً",
          )}
          radius="md"
        />
      </DeleteModal>

      {canGenerateBoq && contract ? (
        <ContractBoqModal opened={boqOpened} onClose={closeBoq} contract={contract} />
      ) : null}

      {contract ? (
        <UpdateLegacyItemModal
          opened={itemModalOpened}
          onClose={() => {
            closeItemModal();
            setItemToUpdate(null);
          }}
          contract={contract}
          item={itemToUpdate}
        />
      ) : null}
    </div>
  );
}

type ContractKindFilter = "all" | SalesLineKind;

function ContractItemSections({
  items,
  locale,
  currency,
  dimensionUnit,
  canEditItems,
  onEditItem,
}: {
  items: ContractItem[];
  locale: Locale;
  currency: string;
  dimensionUnit: string;
  canEditItems: boolean;
  onEditItem: (item: ContractItem) => void;
}) {
  const { translate } = useI18n();
  const [search, setSearch] = useState("");
  const normalizedQuery = normalizeSearchText(search);
  const isSearching = normalizedQuery.length > 0;

  // Line numbers come from the unfiltered group so they stay stable while searching.
  const groups = useMemo(() => {
    const { productItems, materialItems, suppliedProductItems } = partitionContractItemsByKind(items);
    return (
      [
        { kind: SALES_LINE_KINDS.PRODUCT, items: productItems },
        { kind: SALES_LINE_KINDS.SUPPLIED_PRODUCT, items: suppliedProductItems },
        { kind: SALES_LINE_KINDS.MATERIAL, items: materialItems },
      ] as const
    )
      .filter((group) => group.items.length > 0)
      .map((group) => ({
        kind: group.kind,
        totalCount: group.items.length,
        entries: group.items.flatMap((item, index) => {
          const match = matchContractItemSearch(item, normalizedQuery);
          return match ? [{ item, index, match }] : [];
        }),
      }));
  }, [items, normalizedQuery]);

  const showKindFilter = groups.length > 1;
  const [kindFilter, setKindFilter] = useState<ContractKindFilter>("all");
  const activeFilter: ContractKindFilter =
    kindFilter === "all" || groups.some((group) => group.kind === kindFilter) ? kindFilter : "all";
  const scopedGroups = activeFilter === "all" ? groups : groups.filter((group) => group.kind === activeFilter);
  const visibleGroups = scopedGroups.filter((group) => group.entries.length > 0);
  const showHeadings = showKindFilter && activeFilter === "all";
  const matchedTotal = groups.reduce((sum, group) => sum + group.entries.length, 0);
  const visibleResultCount = visibleGroups.reduce((sum, group) => sum + group.entries.length, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {showKindFilter ? (
          <ContractKindFilter
            value={activeFilter}
            onChange={setKindFilter}
            options={[
              { value: "all", label: translate("All", "الكل"), count: matchedTotal },
              ...groups.map((group) => ({
                value: group.kind,
                label: getSalesLineKindLabel(group.kind, locale),
                count: group.entries.length,
              })),
            ]}
          />
        ) : null}
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder={translate("Search by name, code, or serial number", "ابحث بالاسم أو الكود أو الرقم المسلسل")}
          aria-label={translate("Search contract items", "البحث في بنود العقد")}
          leftSection={<Search size={16} />}
          rightSection={
            search ? (
              <CloseButton size="sm" onClick={() => setSearch("")} aria-label={translate("Clear search", "مسح البحث")} />
            ) : null
          }
          radius="md"
          styles={{ input: { "--input-bd": "transparent" } }}
          className={showKindFilter ? "w-full sm:ms-auto sm:w-80" : "w-full"}
        />
      </div>
      {isSearching ? (
        <span className="text-sm text-gray-500 tabular-nums">
          {visibleResultCount === 1
            ? translate("1 result", "نتيجة واحدة")
            : translate(`${visibleResultCount} results`, `${visibleResultCount} نتائج`)}
        </span>
      ) : null}
      {isSearching && visibleGroups.length === 0 ? (
        <NoResultsSection
          keyword={search.trim()}
          button={{ text: translate("Clear search", "مسح البحث"), onClick: () => setSearch("") }}
        />
      ) : (
        visibleGroups.map((group) => (
          <ItemKindSection key={group.kind} title={showHeadings ? getSalesLineKindLabel(group.kind, locale) : undefined}>
            {group.entries.map(({ item, index, match }) => (
              <ContractItemCard
                key={item.id}
                item={item}
                index={index}
                units={match.units}
                unitsFiltered={match.unitsFiltered}
                locale={locale}
                currency={currency}
                dimensionUnit={dimensionUnit}
                canEdit={canEditItems && !item.cancelledAt}
                onEdit={() => onEditItem(item)}
              />
            ))}
          </ItemKindSection>
        ))
      )}
    </div>
  );
}

function ContractKindFilter({
  value,
  onChange,
  options,
}: {
  value: ContractKindFilter;
  onChange: (value: ContractKindFilter) => void;
  options: { value: ContractKindFilter; label: string; count: number }[];
}) {
  return (
    <Tabs
      value={value}
      onChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) onChange(option.value);
      }}
      color="haze"
      className="max-w-full min-w-0"
      styles={{
        list: {
          flexWrap: "nowrap",
          overflowX: "auto",
          overscrollBehaviorX: "contain",
        },
        tab: { flexShrink: 0 },
      }}
    >
      <Tabs.List>
        {options.map((option) => (
          <Tabs.Tab
            key={option.value}
            value={option.value}
            rightSection={<span className="text-xs tabular-nums">{option.count}</span>}
          >
            {option.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs>
  );
}

function ItemKindSection({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      {title ? <h3 className="text-sm font-semibold text-gray-800">{title}</h3> : null}
      {children}
    </div>
  );
}

function ContractItemCard({
  item,
  index,
  units,
  unitsFiltered,
  locale,
  currency,
  dimensionUnit,
  canEdit,
  onEdit,
}: {
  item: ContractItem;
  index: number;
  units: ContractProductUnit[];
  unitsFiltered: boolean;
  locale: Locale;
  currency: string;
  dimensionUnit: string;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const { translate } = useI18n();
  const lineTitle = item.title?.trim() || "";
  const cancelled = !!item.cancelledAt;
  const lineAmount = item.unitPrice == null ? null : item.quantity * item.unitPrice;
  const isMaterial = item.itemType === LINE_ITEM_TYPES.MATERIAL;
  const lineKind = getSalesLineKind(item.itemType, isMaterial ? item.material.materialType : null);
  const totalUnits = isMaterial ? 0 : item.productUnits.length;
  const columns = visibleUnitColumns(isMaterial ? [] : item.productUnits);
  const serialWidth = columns.length === 0 ? "100%" : "16%";
  const entityTitle = isMaterial ? item.material.title : item.product.title;
  const entityCode = isMaterial ? item.material.code : item.product.code;
  const entityHref = isMaterial ? `/warehouse/materials/${entityCode}` : `/products/${entityCode}`;
  const entityPermission = isMaterial ? PERMISSIONS.READ_MATERIALS : PERMISSIONS.READ_PRODUCTS;
  const quantityLabel = isMaterial ? formatQuantity(item.quantity) : String(item.quantity);

  return (
    <article
      className={[
        "overflow-hidden rounded-xl",
        cancelled ? "bg-white ring-1 ring-clay-100 ring-inset" : "bg-white",
      ].join(" ")}
    >
      <header
        className={[
          "flex flex-wrap items-center justify-between gap-2 px-4 py-2.5",
          cancelled ? "bg-clay-50" : "bg-gray-50",
        ].join(" ")}
      >
        <h3
          className={[
            "flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold",
            cancelled ? "text-gray-500" : "text-gray-900",
          ].join(" ")}
        >
          <span
            className={[
              "inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-semibold tabular-nums",
              cancelled ? "bg-white text-clay-700" : "bg-haze-100 text-haze-700",
            ].join(" ")}
          >
            {index + 1}
          </span>
          <span
            className={[
              "rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-gray-600",
              cancelled ? "bg-white" : "bg-gray-100",
            ].join(" ")}
          >
            {getSalesLineKindLabel(lineKind, locale)}
          </span>
          <ProtectedLink permission={entityPermission} href={entityHref} className="min-w-0 leading-relaxed hover:underline">
            {entityTitle}
          </ProtectedLink>
          <span
            className={[
              "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5",
              cancelled ? "bg-white" : "bg-gray-100",
            ].join(" ")}
          >
            <ProtectedLink
              permission={entityPermission}
              href={entityHref}
              className="font-mono text-xs font-medium text-gray-700 hover:underline"
            >
              {entityCode}
            </ProtectedLink>
            <CopyButton text={entityCode} />
          </span>
          {cancelled ? (
            <span className="bg-clay-100 text-clay-700 shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
              {translate("Cancelled", "ملغي")}
            </span>
          ) : null}
        </h3>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={[
              "text-sm font-semibold tabular-nums",
              cancelled ? "text-gray-400 line-through" : "text-gray-900",
            ].join(" ")}
          >
            {lineAmount == null ? translate("Not priced", "غير مسعّر") : formatMoney(lineAmount)}
          </span>
          {canEdit ? (
            <ActionsMenu>
              <Menu.Item leftSection={<Pencil size={14} />} onClick={onEdit}>
                {translate("Edit line", "تعديل البند")}
              </Menu.Item>
            </ActionsMenu>
          ) : null}
        </div>
      </header>

      <div className="flex flex-col gap-3 p-4">
        {lineTitle ? <p className="text-sm leading-relaxed text-gray-600">{lineTitle}</p> : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-gray-600">
          {isMaterial ? (
            lineKind === SALES_LINE_KINDS.SUPPLIED_PRODUCT ? null : (
              <span>{getMaterialUnitLabel(item.unitOfMeasurementSelected, locale)}</span>
            )
          ) : (
            <span>{formatDimensionLabel(item.productDimension, dimensionUnit)}</span>
          )}
          <span className="tabular-nums">
            {item.unitPrice == null
              ? `${quantityLabel} · ${translate("Not priced", "غير مسعّر")}`
              : `${quantityLabel} × ${formatMoney(item.unitPrice)} ${currency}`}
          </span>
          {units.length > 0 ? (
            <span className="text-xs font-medium text-gray-500 tabular-nums">
              {unitsFiltered
                ? translate(`${units.length} of ${totalUnits} units match`, `${units.length} من ${totalUnits} وحدات مطابقة`)
                : translate(`${units.length} units`, `${units.length} وحدات`)}
            </span>
          ) : null}
        </div>

        {item.notes?.trim() ? <p className="text-sm whitespace-pre-wrap text-gray-700">{item.notes.trim()}</p> : null}

        {item.cancellationReason?.trim() ? (
          <p className="text-clay-700 text-xs whitespace-pre-wrap">
            {translate("Cancellation reason", "سبب الإلغاء")}: {item.cancellationReason.trim()}
          </p>
        ) : null}

        {units.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <Table className="w-full table-fixed text-nowrap" verticalSpacing="xs" highlightOnHover>
              <Table.Thead>
                <Table.Tr className="bg-gray-50">
                  <Table.Th w={serialWidth}>{translate("Serial", "الرقم المسلسل")}</Table.Th>
                  {columns.map((column) => (
                    <Table.Th key={column.key} w={column.width}>
                      {translate(column.label.en, column.label.ar)}
                    </Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {units.map((unit) => (
                  <UnitRow key={unit.id} unit={unit} locale={locale} columns={columns} />
                ))}
              </Table.Tbody>
            </Table>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function UnitRow({ unit, locale, columns }: { unit: ContractProductUnit; locale: Locale; columns: typeof UNIT_COLUMNS }) {
  const cancelled = !!unit.cancelledAt;

  return (
    <Table.Tr className={cancelled ? "text-gray-400" : "text-gray-600"}>
      <Table.Td className={cancelled ? "font-mono font-semibold text-gray-400" : "font-mono font-semibold text-gray-800"}>
        {unit.serialNumber}
      </Table.Td>
      {columns.map((column) => (
        <Table.Td key={column.key}>
          <UnitDate value={unit[column.key]} locale={locale} />
        </Table.Td>
      ))}
    </Table.Tr>
  );
}
