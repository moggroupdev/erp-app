"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Table, TextInput } from "@mantine/core";
import { Search, X } from "lucide-react";
import LayoutBox from "@/components/ui/layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import NoResultsSection from "@/components/ui/sections/no-results";
import PaginationHandler from "@/components/ui/pagination-handler";
import CopyButton from "@/components/ui/copy-button";
import RefetchButton from "@/components/ui/refetch-button";
import ProtectedLink from "@/components/ui/protected-link";
import { EmptyValue } from "@/components/ui/entity-details";
import SelectCustomer from "@/components/global/selections/remote-based/select-customer";
import useDocumentTitle from "@/hooks/use-document-title";
import useDebouncedState from "@/hooks/use-debounced-state";
import useHandlePreviousFilters from "@/hooks/use-handle-previous-filters";
import usePrivateRequest from "@/hooks/use-private-request";
import customerReceptionsApi from "@/lib/api/customer-receptions";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import getErrorMessage from "@/lib/helpers/get-error-message";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";
import { useI18n } from "@/lib/i18n/hooks";
import type { CustomerReceptionListItem } from "@/types/customer-reception";

const PAGE_TITLE = { en: "Reception vouchers", ar: "سندات الاستلام" };
const PAGE_SIZE = 25;

export default function Page() {
  const { locale, translate } = useI18n();
  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const router = useRouter();
  const urlSearchParams = useSearchParams();
  const privateRequest = usePrivateRequest();

  const [activePage, setActivePage] = useState(parseInt(urlSearchParams.get("page") || "1"));
  const [customerId, setCustomerId] = useState<string | null>(urlSearchParams.get("customerId") || null);
  const {
    value: keyword,
    debouncedValue: debouncedKeyword,
    setPendingValue: setPendingKeyword,
    setImmediateValue: setImmediateKeyword,
  } = useDebouncedState(urlSearchParams.get("keyword") || "");

  const urlParams = {
    page: activePage.toString(),
    keyword: debouncedKeyword,
    customerId: customerId || "",
  };
  const params = { limit: PAGE_SIZE, sortBy: "-code", ...removeEmptyParams(urlParams) };

  const resetAllFilters = () => {
    setActivePage(1);
    setImmediateKeyword("");
    setCustomerId(null);
  };

  const { filtersChanged, updatePreviousFilters } = useHandlePreviousFilters({ debouncedKeyword, customerId });

  const {
    data: paginatedReceptions,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.customerReceptions.list(params),
    queryFn: ({ signal }) => customerReceptionsApi.list({ privateRequest, params, signal }),
    placeholderData: keepPreviousData,
    staleTime: staleTimes.customerReceptions,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";

  useEffect(() => {
    router.replace(`?` + new URLSearchParams(removeEmptyParams(urlParams)), { scroll: false });

    const newFilters = { debouncedKeyword, customerId };
    if (filtersChanged(newFilters)) {
      updatePreviousFilters(newFilters);
      if (activePage !== 1) {
        setActivePage(1);
        return;
      }
    }

    window.scrollTo({ top: 0, behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage, debouncedKeyword, customerId]);

  return (
    <LayoutBox
      header={{
        backLink: true,
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        sideElements: <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />,
      }}
    >
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
        <div className="col-span-1 md:col-span-3">
          <TextInput
            value={keyword}
            onChange={(event) => setPendingKeyword(event.currentTarget.value)}
            placeholder={translate("Search...", "ابحث...")}
            leftSection={<Search size={15} />}
            radius="md"
            rightSection={
              keyword ? (
                <button type="button" onClick={() => setImmediateKeyword("")}>
                  <X size={15} />
                </button>
              ) : undefined
            }
          />
        </div>

        <SelectCustomer
          value={customerId}
          setValue={setCustomerId}
          placeholder={translate("Filter by customer", "تصفية بالعميل")}
          searchable
          clearable
        />
      </div>

      {isFetching ? (
        <LoadingSection message={translate("Loading reception vouchers...", "جاري تحميل سندات الاستلام...")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading reception vouchers", "خطأ في تحميل سندات الاستلام")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : (
        paginatedReceptions &&
        (paginatedReceptions.data.length === 0 ? (
          debouncedKeyword || customerId ? (
            <NoResultsSection
              keyword={debouncedKeyword || translate("selected filters", "الفلاتر المحددة")}
              button={{ text: translate("View All", "عرض الكل"), onClick: resetAllFilters }}
            />
          ) : (
            <EmptySection useDefaultImg message={translate("No reception vouchers found", "لا توجد سندات استلام")} />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="text-nowrap" verticalSpacing="xs" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{translate("Reception voucher number", "رقم سند الاستلام")}</Table.Th>
                    <Table.Th>{translate("Customer", "العميل")}</Table.Th>
                    <Table.Th>{translate("Contract review", "مراجعة العقد")}</Table.Th>
                    <Table.Th>{translate("Received at", "تاريخ الاستلام")}</Table.Th>
                    <Table.Th>{translate("Delivery", "النقل والتشوين")}</Table.Th>
                    <Table.Th>{translate("Installation", "التركيب")}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {paginatedReceptions.data.map((reception) => {
                    const voucherNumber =
                      reception.legacyNumber != null ? String(reception.legacyNumber) : null;
                    const contractNumber = reception.contract.legacyNumber?.trim() || null;

                    return (
                      <Table.Tr key={reception.id} className="text-gray-600">
                        <Table.Td className="font-semibold text-gray-800">
                          <div className="flex items-center gap-1.5">
                            <ProtectedLink
                              permission={PERMISSIONS.READ_CUSTOMER_RECEPTIONS}
                              href={`/fulfillment/receptions/${reception.id}`}
                              className="font-mono tabular-nums hover:underline"
                            >
                              {voucherNumber ?? <EmptyValue />}
                            </ProtectedLink>
                            {voucherNumber ? <CopyButton text={voucherNumber} /> : null}
                          </div>
                        </Table.Td>
                        <Table.Td>
                          <ProtectedLink
                            permission={PERMISSIONS.READ_CUSTOMERS}
                            href={`/sales/customers/${reception.customer.id}`}
                            className="hover:underline"
                          >
                            {reception.customer.name}
                          </ProtectedLink>
                        </Table.Td>
                        <Table.Td className="font-mono">
                          {contractNumber ? (
                            <ProtectedLink
                              permission={PERMISSIONS.READ_CONTRACTS}
                              href={`/sales/contracts/${reception.contract.id}`}
                              className="hover:underline"
                            >
                              {contractNumber}
                            </ProtectedLink>
                          ) : (
                            <EmptyValue />
                          )}
                        </Table.Td>
                        <Table.Td>{formatDateAndTime(reception.receivedAt, locale)}</Table.Td>
                        <Table.Td className="font-mono">
                          {reception.delivery ? reception.delivery.code : <EmptyValue />}
                        </Table.Td>
                        <Table.Td className="font-mono">
                          {reception.installation ? reception.installation.code : <EmptyValue />}
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </div>
            <PaginationHandler<CustomerReceptionListItem>
              paginatedData={paginatedReceptions}
              activePage={activePage}
              setActivePage={setActivePage}
            />
          </>
        ))
      )}
    </LayoutBox>
  );
}
