"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Table } from "@mantine/core";
import CopyButton from "@/components/ui/copy-button";
import { EmptyValue } from "@/components/ui/entity-details";
import PaginationHandler from "@/components/ui/pagination-handler";
import ProtectedLink from "@/components/ui/protected-link";
import EmptySection from "@/components/ui/sections/empty";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import usePrivateRequest from "@/hooks/use-private-request";
import customerReturnsApi from "@/lib/api/customer-returns";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { CustomerReturnListItem } from "@/types/customer-return";

const PAGE_SIZE = 25;

export default function ContractReturnsSection({ contractId }: { contractId: string }) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const [activePage, setActivePage] = useState(1);

  const params = {
    contractId,
    limit: PAGE_SIZE,
    page: activePage,
    sortBy: "-returnedAt",
  };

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

  if (isFetching) {
    return <LoadingSection message={translate("Loading return vouchers...", "جاري تحميل سندات الارتجاع...")} />;
  }

  if (errorMessage) {
    return (
      <ErrorSection
        errorTitle={translate("Error loading return vouchers", "خطأ في تحميل سندات الارتجاع")}
        errorMessage={errorMessage}
        button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
      />
    );
  }

  if (!paginatedReturns || paginatedReturns.data.length === 0) {
    return (
      <EmptySection
        message={translate("No return vouchers for this contract review", "لا توجد سندات ارتجاع لمراجعة العقد هذه")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-xl bg-white">
        <Table className="text-nowrap" verticalSpacing="xs">
          <Table.Thead className="bg-gray-50">
            <Table.Tr>
              <Table.Th>{translate("Return code", "كود الارتجاع")}</Table.Th>
              <Table.Th>{translate("Customer", "العميل")}</Table.Th>
              <Table.Th>{translate("Contract review", "مراجعة العقد")}</Table.Th>
              <Table.Th>{translate("Date", "التاريخ")}</Table.Th>
              <Table.Th>{translate("Entered at", "تاريخ الادخال")}</Table.Th>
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
    </div>
  );
}
