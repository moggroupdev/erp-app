"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Menu, Select, Table, TextInput, Tooltip } from "@mantine/core";
import { Plus, Search, X } from "lucide-react";
import SelectCustomer from "@/components/global/selections/remote-based/select-customer";
import ActionsMenu from "@/components/ui/actions-menu";
import CopyButton from "@/components/ui/copy-button";
import { EmptyValue } from "@/components/ui/entity-details";
import LayoutBox from "@/components/ui/layout-box";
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
import customerReturnsApi from "@/lib/api/customer-returns";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import getErrorMessage from "@/lib/helpers/get-error-message";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { CustomerReturnListItem } from "@/types/customer-return";

const PAGE_TITLE = { en: "Return vouchers", ar: "سندات الارتجاع" };
const PAGE_SIZE = 25;

const DEFAULT_SORT = "-returnedAt";

const SORT_OPTIONS = [
  { value: "-returnedAt", en: "Date (newest first)", ar: "التاريخ (الأحدث أولاً)" },
  { value: "returnedAt", en: "Date (oldest first)", ar: "التاريخ (الأقدم أولاً)" },
  { value: "-createdAt", en: "Entry date (newest first)", ar: "تاريخ الادخال (الأحدث أولاً)" },
  { value: "createdAt", en: "Entry date (oldest first)", ar: "تاريخ الادخال (الأقدم أولاً)" },
  { value: "-code", en: "Code (Z-A)", ar: "الكود (ي-أ)" },
  { value: "code", en: "Code (A-Z)", ar: "الكود (أ-ي)" },
] as const;

type ReturnSort = (typeof SORT_OPTIONS)[number]["value"];

function isReturnSort(value: string | null): value is ReturnSort {
  return SORT_OPTIONS.some((option) => option.value === value);
}

export default function Page() {
  const { locale, translate } = useI18n();
  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const router = useRouter();
  const getLocalizedHref = useLocaleHref();
  const urlSearchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const canAddReturn = useHasPermission(PERMISSIONS.ADD_CUSTOMER_RETURN);

  const [activePage, setActivePage] = useState(parseInt(urlSearchParams.get("page") || "1"));
  const [customerId, setCustomerId] = useState<string | null>(urlSearchParams.get("customerId") || null);
  const {
    value: keyword,
    debouncedValue: debouncedKeyword,
    setPendingValue: setPendingKeyword,
    setImmediateValue: setImmediateKeyword,
  } = useDebouncedState(urlSearchParams.get("keyword") || "");
  const initialSort = urlSearchParams.get("sortBy");
  const [sortBy, setSortBy] = useState<ReturnSort>(isReturnSort(initialSort) ? initialSort : DEFAULT_SORT);

  const urlParams = {
    page: activePage.toString(),
    keyword: debouncedKeyword,
    customerId: customerId || "",
    sortBy,
  };
  const params = { limit: PAGE_SIZE, ...removeEmptyParams(urlParams) };

  const hasActiveFilters = !!debouncedKeyword || !!customerId;

  const resetAllFilters = () => {
    setActivePage(1);
    setImmediateKeyword("");
    setCustomerId(null);
  };

  const { filtersChanged, updatePreviousFilters } = useHandlePreviousFilters({
    debouncedKeyword,
    customerId,
    sortBy,
  });

  const {
    data: paginatedReturns,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.customerReturns.list(params),
    queryFn: ({ signal }) => customerReturnsApi.list({ privateRequest, params, signal }),
    placeholderData: keepPreviousData,
    staleTime: staleTimes.customerReturns,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";

  useEffect(() => {
    router.replace(`?` + new URLSearchParams(removeEmptyParams(urlParams)), { scroll: false });

    const newFilters = { debouncedKeyword, customerId, sortBy };
    if (filtersChanged(newFilters)) {
      updatePreviousFilters(newFilters);
      if (activePage !== 1) {
        setActivePage(1);
        return;
      }
    }

    window.scrollTo({ top: 0, behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage, debouncedKeyword, customerId, sortBy]);

  return (
    <LayoutBox
      header={{
        backLink: true,
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        sideElements: (
          <div className="flex items-center gap-3">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {canAddReturn ? (
              <ActionsMenu>
                <Menu.Item
                  component={Link}
                  href={getLocalizedHref("/fulfillment/returns/create")}
                  leftSection={<Plus size={14} />}
                >
                  {translate("Create return voucher", "إنشاء سند ارتجاع")}
                </Menu.Item>
              </ActionsMenu>
            ) : null}
          </div>
        ),
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <TextInput
          value={keyword}
          onChange={(event) => setPendingKeyword(event.currentTarget.value)}
          placeholder={translate("Search...", "ابحث...")}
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

        <SelectCustomer
          value={customerId}
          setValue={setCustomerId}
          placeholder={translate("Filter by customer", "تصفية بالعميل")}
          searchable
          clearable
          className="min-w-56 sm:w-64"
        />

        <Select
          value={sortBy}
          onChange={(value) => {
            if (isReturnSort(value)) setSortBy(value);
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

      {isFetching ? (
        <LoadingSection message={translate("Loading return vouchers...", "جاري تحميل سندات الارتجاع...")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading return vouchers", "خطأ في تحميل سندات الارتجاع")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : (
        paginatedReturns &&
        (paginatedReturns.data.length === 0 ? (
          hasActiveFilters ? (
            <NoResultsSection
              keyword={debouncedKeyword || translate("selected filters", "الفلاتر المحددة")}
              button={{ text: translate("View All", "عرض الكل"), onClick: resetAllFilters }}
            />
          ) : (
            <EmptySection useDefaultImg message={translate("No return vouchers found", "لا توجد سندات ارتجاع")} />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="text-nowrap" verticalSpacing="xs" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{translate("Return code", "كود الارتجاع")}</Table.Th>
                    <Table.Th>{translate("Customer", "العميل")}</Table.Th>
                    <Table.Th>{translate("Contract review", "مراجعة العقد")}</Table.Th>
                    <Table.Th>{translate("Date", "التاريخ")}</Table.Th>
                    <Table.Th>{translate("Entered at", "تاريخ الادخال")}</Table.Th>
                    <Table.Th>{translate("Notes", "الملاحظات")}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {paginatedReturns.data.map((customerReturn) => {
                    const contractNumber = customerReturn.contract.legacyNumber?.trim() || null;

                    return (
                      <Table.Tr key={customerReturn.id} className="text-gray-600">
                        <Table.Td className="font-semibold text-gray-800">
                          <div className="flex items-center gap-1.5">
                            <ProtectedLink
                              permission={PERMISSIONS.READ_CUSTOMER_RETURNS}
                              href={`/fulfillment/returns/${customerReturn.id}`}
                              className="font-mono hover:underline"
                            >
                              {customerReturn.code}
                            </ProtectedLink>
                            <CopyButton text={customerReturn.code} />
                          </div>
                        </Table.Td>
                        <Table.Td>
                          <ProtectedLink
                            permission={PERMISSIONS.READ_CUSTOMERS}
                            href={`/sales/customers/${customerReturn.customer.id}`}
                            className="hover:underline"
                          >
                            {customerReturn.customer.name}
                          </ProtectedLink>
                        </Table.Td>
                        <Table.Td className="font-mono">
                          {contractNumber ? (
                            <ProtectedLink
                              permission={PERMISSIONS.READ_CONTRACTS}
                              href={`/sales/contracts/${customerReturn.contract.id}`}
                              className="hover:underline"
                            >
                              {contractNumber}
                            </ProtectedLink>
                          ) : (
                            <EmptyValue />
                          )}
                        </Table.Td>
                        <Table.Td>{formatDate(customerReturn.returnedAt, locale)}</Table.Td>
                        <Table.Td>{formatDateAndTime(customerReturn.createdAt, locale)}</Table.Td>
                        <Table.Td className="max-w-xs whitespace-normal">
                          {customerReturn.notes?.trim() ? (
                            <Tooltip
                              label={
                                <span className="whitespace-pre-wrap">{customerReturn.notes.trim()}</span>
                              }
                              multiline
                              maw={320}
                              withArrow
                            >
                              <span className="block max-w-xs truncate">{customerReturn.notes.trim()}</span>
                            </Tooltip>
                          ) : (
                            <EmptyValue />
                          )}
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </div>
            <PaginationHandler<CustomerReturnListItem>
              paginatedData={paginatedReturns}
              activePage={activePage}
              setActivePage={setActivePage}
            />
          </>
        ))
      )}
    </LayoutBox>
  );
}
