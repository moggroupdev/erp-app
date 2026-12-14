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
import customerReceptionsApi from "@/lib/api/customer-receptions";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDate, formatDateAndTime } from "@/lib/helpers/date-formaters";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { CustomerReceptionListItem } from "@/types/customer-reception";

const PAGE_SIZE = 25;

export default function ContractReceptionsSection({ contractId }: { contractId: string }) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const [activePage, setActivePage] = useState(1);

  const params = {
    contractId,
    limit: PAGE_SIZE,
    page: activePage,
    sortBy: "-legacyNumber",
  };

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

  if (isFetching) {
    return <LoadingSection message={translate("Loading reception vouchers...", "جاري تحميل سندات الاستلام...")} />;
  }

  if (errorMessage) {
    return (
      <ErrorSection
        errorTitle={translate("Error loading reception vouchers", "خطأ في تحميل سندات الاستلام")}
        errorMessage={errorMessage}
        button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
      />
    );
  }

  if (!paginatedReceptions || paginatedReceptions.data.length === 0) {
    return (
      <EmptySection
        message={translate("No reception vouchers for this contract review", "لا توجد سندات استلام لمراجعة العقد هذه")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-xl bg-white">
        <Table className="text-nowrap" verticalSpacing="xs">
          <Table.Thead className="bg-gray-50">
            <Table.Tr>
              <Table.Th>{translate("Reception voucher number", "رقم سند الاستلام")}</Table.Th>
              <Table.Th>{translate("Customer", "العميل")}</Table.Th>
              <Table.Th>{translate("Contract review", "مراجعة العقد")}</Table.Th>
              <Table.Th>{translate("Date", "التاريخ")}</Table.Th>
              <Table.Th>{translate("Entered at", "تاريخ الادخال")}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {paginatedReceptions.data.map((reception) => {
              const voucherNumber = reception.legacyNumber != null ? String(reception.legacyNumber) : null;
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
                  <Table.Td>{formatDate(reception.receivedAt, locale)}</Table.Td>
                  <Table.Td>{formatDateAndTime(reception.createdAt, locale)}</Table.Td>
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
    </div>
  );
}
