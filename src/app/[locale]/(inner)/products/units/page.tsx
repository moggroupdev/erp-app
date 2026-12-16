"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Button, Menu, Select, Table, TextInput } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Printer, Search, X } from "lucide-react";
import SelectCustomer from "@/components/global/selections/remote-based/select-customer";
import SelectContract from "@/components/global/selections/remote-based/select-contract";
import SelectProduct from "@/components/global/selections/remote-based/select-product";
import ActionsMenu from "@/components/ui/actions-menu";
import CopyButton from "@/components/ui/copy-button";
import DatePickerInput from "@/components/ui/date-picker-input";
import { EmptyValue } from "@/components/ui/entity-details";
import LayoutBox from "@/components/ui/layout-box";
import LocalizedSelect from "@/components/ui/localized-select";
import PaginationHandler from "@/components/ui/pagination-handler";
import ProtectedLink from "@/components/ui/protected-link";
import RefetchButton from "@/components/ui/refetch-button";
import EmptySection from "@/components/ui/sections/empty";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import NoResultsSection from "@/components/ui/sections/no-results";
import useDebouncedState from "@/hooks/use-debounced-state";
import useDocumentTitle from "@/hooks/use-document-title";
import useHandlePreviousFilters from "@/hooks/use-handle-previous-filters";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import productUnitsApi, { buildProductUnitsFilterParams, type ProductUnitsPrintFilters } from "@/lib/api/product-units";
import { queryKeys } from "@/lib/api/query-keys";
import { PRODUCT_UNIT_STATE_LABELS_LIST, isValidProductUnitState } from "@/lib/constants/enums/derived/product-unit-states";
import { WARRANTY_STATUS_LABELS_LIST, isValidWarrantyStatus } from "@/lib/constants/enums/derived/warranty-statuses";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDate } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import getErrorMessage from "@/lib/helpers/get-error-message";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";
import { useI18n } from "@/lib/i18n/hooks";
import type { ProductUnitListItem } from "@/types/product-unit";
import { ProductUnitStateBadge, WarrantyStatusBadge } from "./components/product-unit-badges";
import PrintProductUnitsModal from "./components/print-product-units-modal";

const PAGE_TITLE = { en: "Product Units", ar: "المعدّات" };
const PAGE_SIZE = 25;
const DEFAULT_SORT = "-createdAt";

const SORT_OPTIONS = [
  { value: "-createdAt", en: "Entry date (newest first)", ar: "تاريخ الادخال (الأحدث أولاً)" },
  { value: "createdAt", en: "Entry date (oldest first)", ar: "تاريخ الادخال (الأقدم أولاً)" },
  { value: "serialNumber", en: "Serial number (A-Z)", ar: "الرقم التسلسلي (أ-ي)" },
  { value: "-serialNumber", en: "Serial number (Z-A)", ar: "الرقم التسلسلي (ي-أ)" },
  { value: "-customerReceivedAt", en: "Customer received (newest first)", ar: "استلام العميل (الأحدث أولاً)" },
  { value: "customerReceivedAt", en: "Customer received (oldest first)", ar: "استلام العميل (الأقدم أولاً)" },
  { value: "-warrantyStartedAt", en: "Warranty start (newest first)", ar: "بداية الضمان (الأحدث أولاً)" },
  { value: "warrantyStartedAt", en: "Warranty start (oldest first)", ar: "بداية الضمان (الأقدم أولاً)" },
] as const;

type ProductUnitSort = (typeof SORT_OPTIONS)[number]["value"];

function isProductUnitSort(value: string | null): value is ProductUnitSort {
  return SORT_OPTIONS.some((option) => option.value === value);
}

function readStateParam(value: string | null) {
  return value && isValidProductUnitState(value) ? value : null;
}

function readWarrantyParam(value: string | null) {
  return value && isValidWarrantyStatus(value) ? value : null;
}

export default function Page() {
  const { locale, translate, translation } = useI18n();
  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const router = useRouter();
  const urlSearchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const canPrintList = useHasPermission(PERMISSIONS.PRINT_PRODUCT_UNITS_LIST);
  const [printModalOpened, { open: openPrintModal, close: closePrintModal }] = useDisclosure(false);

  const [activePage, setActivePage] = useState(parseInt(urlSearchParams.get("page") || "1"));
  const [productCode, setProductCode] = useState<string | null>(urlSearchParams.get("productCode") || null);
  const [customerId, setCustomerId] = useState<string | null>(urlSearchParams.get("customerId") || null);
  const [contractId, setContractId] = useState<string | null>(urlSearchParams.get("contractId") || null);
  const [state, setState] = useState<string | null>(readStateParam(urlSearchParams.get("state")));
  const [warrantyStatus, setWarrantyStatus] = useState<string | null>(
    readWarrantyParam(urlSearchParams.get("warrantyStatus")),
  );
  const [customerReceivedFrom, setCustomerReceivedFrom] = useState<string | null>(
    urlSearchParams.get("customerReceivedFrom") || null,
  );
  const [customerReceivedTo, setCustomerReceivedTo] = useState<string | null>(
    urlSearchParams.get("customerReceivedTo") || null,
  );
  const [warrantyStartedFrom, setWarrantyStartedFrom] = useState<string | null>(
    urlSearchParams.get("warrantyStartedFrom") || null,
  );
  const [warrantyStartedTo, setWarrantyStartedTo] = useState<string | null>(
    urlSearchParams.get("warrantyStartedTo") || null,
  );
  const {
    value: keyword,
    debouncedValue: debouncedKeyword,
    setPendingValue: setPendingKeyword,
    setImmediateValue: setImmediateKeyword,
  } = useDebouncedState(urlSearchParams.get("keyword") || "");
  const initialSort = urlSearchParams.get("sortBy");
  const [sortBy, setSortBy] = useState<ProductUnitSort>(isProductUnitSort(initialSort) ? initialSort : DEFAULT_SORT);

  const filters: ProductUnitsPrintFilters = {
    keyword: debouncedKeyword,
    productCode,
    customerId,
    contractId,
    state,
    warrantyStatus,
    customerReceivedFrom,
    customerReceivedTo,
    warrantyStartedFrom,
    warrantyStartedTo,
  };

  const urlParams = {
    page: activePage.toString(),
    keyword: debouncedKeyword,
    productCode: productCode || "",
    customerId: customerId || "",
    contractId: contractId || "",
    state: state || "",
    warrantyStatus: warrantyStatus || "",
    customerReceivedFrom: customerReceivedFrom || "",
    customerReceivedTo: customerReceivedTo || "",
    warrantyStartedFrom: warrantyStartedFrom || "",
    warrantyStartedTo: warrantyStartedTo || "",
    sortBy,
  };
  const params = { limit: PAGE_SIZE, sortBy, page: activePage.toString(), ...buildProductUnitsFilterParams(filters) };

  const hasActiveFilters =
    !!debouncedKeyword ||
    !!productCode ||
    !!customerId ||
    !!contractId ||
    !!state ||
    !!warrantyStatus ||
    !!customerReceivedFrom ||
    !!customerReceivedTo ||
    !!warrantyStartedFrom ||
    !!warrantyStartedTo;

  const resetAllFilters = () => {
    setActivePage(1);
    setImmediateKeyword("");
    setProductCode(null);
    setCustomerId(null);
    setContractId(null);
    setState(null);
    setWarrantyStatus(null);
    setCustomerReceivedFrom(null);
    setCustomerReceivedTo(null);
    setWarrantyStartedFrom(null);
    setWarrantyStartedTo(null);
  };

  const { filtersChanged, updatePreviousFilters } = useHandlePreviousFilters({
    debouncedKeyword,
    productCode,
    customerId,
    contractId,
    state,
    warrantyStatus,
    customerReceivedFrom,
    customerReceivedTo,
    warrantyStartedFrom,
    warrantyStartedTo,
    sortBy,
  });

  const {
    data: paginatedUnits,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.productUnits.list(params),
    queryFn: ({ signal }) => productUnitsApi.list({ privateRequest, params, signal }),
    placeholderData: keepPreviousData,
    staleTime: staleTimes.productUnits,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";

  useEffect(() => {
    router.replace(`?` + new URLSearchParams(removeEmptyParams(urlParams)), { scroll: false });

    const newFilters = {
      debouncedKeyword,
      productCode,
      customerId,
      contractId,
      state,
      warrantyStatus,
      customerReceivedFrom,
      customerReceivedTo,
      warrantyStartedFrom,
      warrantyStartedTo,
      sortBy,
    };
    if (filtersChanged(newFilters)) {
      updatePreviousFilters(newFilters);
      if (activePage !== 1) {
        setActivePage(1);
        return;
      }
    }

    window.scrollTo({ top: 0, behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activePage,
    debouncedKeyword,
    productCode,
    customerId,
    contractId,
    state,
    warrantyStatus,
    customerReceivedFrom,
    customerReceivedTo,
    warrantyStartedFrom,
    warrantyStartedTo,
    sortBy,
  ]);

  return (
    <LayoutBox
      header={{
        backLink: true,
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        subTitle: translate(
          "Every unit has its own serial number and comes from a contract review line, not from warehouse tools stock.",
          "كل معدّة برقم تسلسلي خاص بها من بنود مراجعات العقود، وليست من مخزون الأدوات في المستودع.",
        ),
        sideElements: (
          <div className="flex items-center gap-3">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {canPrintList ? (
              <ActionsMenu>
                <Menu.Item leftSection={<Printer size={14} />} onClick={openPrintModal}>
                  {translate("Print product units list", "طباعة قائمة المعدّات")}
                </Menu.Item>
              </ActionsMenu>
            ) : null}
          </div>
        ),
      }}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <TextInput
            value={keyword}
            onChange={(event) => setPendingKeyword(event.currentTarget.value)}
            placeholder={translate("Search by serial, contract or customer", "ابحث بالرقم التسلسلي أو العقد أو العميل")}
            leftSection={<Search size={15} />}
            radius="md"
            className="min-w-64 flex-1"
            rightSection={
              keyword ? (
                <button type="button" onClick={() => setImmediateKeyword("")}>
                  <X size={15} />
                </button>
              ) : undefined
            }
          />

          <Select
            value={sortBy}
            onChange={(value) => {
              if (isProductUnitSort(value)) setSortBy(value);
            }}
            label={translate("Sort by", "ترتيب حسب")}
            data={SORT_OPTIONS.map((option) => ({
              value: option.value,
              label: translate(option.en, option.ar),
            }))}
            allowDeselect={false}
            radius="md"
            className="min-w-64 sm:w-72"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SelectProduct
            value={productCode}
            setValue={setProductCode}
            placeholder={translate("Filter by product", "تصفية بالمنتج")}
            searchable
            clearable
          />
          <SelectCustomer
            value={customerId}
            setValue={setCustomerId}
            placeholder={translate("Filter by customer", "تصفية بالعميل")}
            searchable
            clearable
          />
          <SelectContract
            value={contractId}
            setValue={setContractId}
            placeholder={translate("Filter by contract review", "تصفية بمراجعة العقد")}
            searchable
            clearable
          />
          <LocalizedSelect
            labelsList={PRODUCT_UNIT_STATE_LABELS_LIST}
            value={state}
            setValue={setState}
            placeholder={translate("Filter by unit state", "تصفية بحالة المعدّة")}
            clearable
          />
          <LocalizedSelect
            labelsList={WARRANTY_STATUS_LABELS_LIST}
            value={warrantyStatus}
            setValue={setWarrantyStatus}
            placeholder={translate("Filter by warranty", "تصفية بالضمان")}
            clearable
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <DatePickerInput
            value={customerReceivedFrom}
            onChange={setCustomerReceivedFrom}
            label={translate("Customer received from", "استلام العميل من")}
            placeholder={translate("Select start date", "اختر تاريخ البداية")}
            maxDate={customerReceivedTo ?? undefined}
            clearable
          />
          <DatePickerInput
            value={customerReceivedTo}
            onChange={setCustomerReceivedTo}
            label={translate("Customer received to", "استلام العميل إلى")}
            placeholder={translate("Select end date", "اختر تاريخ النهاية")}
            minDate={customerReceivedFrom ?? undefined}
            clearable
          />
          <DatePickerInput
            value={warrantyStartedFrom}
            onChange={setWarrantyStartedFrom}
            label={translate("Warranty start from", "بداية الضمان من")}
            placeholder={translate("Select start date", "اختر تاريخ البداية")}
            maxDate={warrantyStartedTo ?? undefined}
            clearable
          />
          <DatePickerInput
            value={warrantyStartedTo}
            onChange={setWarrantyStartedTo}
            label={translate("Warranty start to", "بداية الضمان إلى")}
            placeholder={translate("Select end date", "اختر تاريخ النهاية")}
            minDate={warrantyStartedFrom ?? undefined}
            clearable
          />
        </div>

        {hasActiveFilters ? (
          <div>
            <Button variant="subtle" color="gray" size="xs" leftSection={<X size={13} />} onClick={resetAllFilters}>
              {translate("Clear all filters", "مسح كل الفلاتر")}
            </Button>
          </div>
        ) : null}
      </div>

      {isFetching ? (
        <LoadingSection message={translate("Loading product units...", "جاري تحميل المعدّات...")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading product units", "خطأ في تحميل المعدّات")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : (
        paginatedUnits &&
        (paginatedUnits.data.length === 0 ? (
          hasActiveFilters ? (
            <NoResultsSection
              keyword={debouncedKeyword || translate("selected filters", "الفلاتر المحددة")}
              button={{ text: translate("View All", "عرض الكل"), onClick: resetAllFilters }}
            />
          ) : (
            <EmptySection useDefaultImg message={translate("No product units found", "لا توجد معدّات")} />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="text-nowrap" verticalSpacing="xs" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{translate("Serial number", "الرقم التسلسلي")}</Table.Th>
                    <Table.Th>{translate("Product", "المنتج")}</Table.Th>
                    <Table.Th>{translate("Contract review", "مراجعة العقد")}</Table.Th>
                    <Table.Th>{translate("Customer", "العميل")}</Table.Th>
                    <Table.Th>{translate("Customer received", "استلام العميل")}</Table.Th>
                    <Table.Th>{translate("Warranty", "الضمان")}</Table.Th>
                    <Table.Th>{translate("State", "الحالة")}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {paginatedUnits.data.map((unit) => (
                    <ProductUnitRow key={unit.id} unit={unit} dimensionUnit={translation.productDimensionUnit} />
                  ))}
                </Table.Tbody>
              </Table>
            </div>
            <PaginationHandler<ProductUnitListItem>
              paginatedData={paginatedUnits}
              activePage={activePage}
              setActivePage={setActivePage}
            />
          </>
        ))
      )}

      <PrintProductUnitsModal opened={printModalOpened} close={closePrintModal} filters={filters} />
    </LayoutBox>
  );
}

function ProductUnitRow({ unit, dimensionUnit }: { unit: ProductUnitListItem; dimensionUnit: string }) {
  const { locale } = useI18n();
  const contractNumber = unit.contract.legacyNumber?.trim() || unit.contract.code;

  return (
    <Table.Tr className="text-gray-600">
      <Table.Td className="font-semibold text-gray-800">
        <div className="flex items-center gap-1.5">
          <ProtectedLink
            permission={PERMISSIONS.READ_PRODUCT_UNITS}
            href={`/products/units/${unit.id}`}
            className="font-mono hover:underline"
          >
            {unit.serialNumber}
          </ProtectedLink>
          <CopyButton text={unit.serialNumber} />
        </div>
        {unit.supplierSerialNumber ? (
          <span className="font-mono text-xs font-normal text-gray-500">{unit.supplierSerialNumber}</span>
        ) : null}
      </Table.Td>
      <Table.Td>
        <div className="flex flex-col">
          <span className="font-medium text-gray-800">{unit.product.title}</span>
          <span className="text-xs text-gray-500">
            <span className="font-mono">{unit.product.code}</span>
            {" · "}
            {formatDimensionLabel(unit.productDimension, dimensionUnit)}
          </span>
        </div>
      </Table.Td>
      <Table.Td className="font-mono">
        <ProtectedLink
          permission={PERMISSIONS.READ_CONTRACTS}
          href={`/sales/contracts/${unit.contract.id}`}
          className="hover:underline"
        >
          {contractNumber}
        </ProtectedLink>
      </Table.Td>
      <Table.Td>
        <ProtectedLink
          permission={PERMISSIONS.READ_CUSTOMERS}
          href={`/sales/customers/${unit.customer.id}`}
          className="hover:underline"
        >
          {unit.customer.name}
        </ProtectedLink>
      </Table.Td>
      <Table.Td>{unit.customerReceivedAt ? formatDate(unit.customerReceivedAt, locale) : <EmptyValue />}</Table.Td>
      <Table.Td>
        <WarrantyStatusBadge status={unit.warrantyStatus} warrantyEndsAt={unit.warrantyEndsAt} showDaysLeft />
      </Table.Td>
      <Table.Td>
        <ProductUnitStateBadge state={unit.state} />
      </Table.Td>
    </Table.Tr>
  );
}
