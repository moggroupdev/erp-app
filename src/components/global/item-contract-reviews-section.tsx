"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Table } from "@mantine/core";
import { FileText } from "lucide-react";
import CopyButton from "@/components/ui/copy-button";
import { EmptyValue } from "@/components/ui/entity-details";
import PaginationHandler from "@/components/ui/pagination-handler";
import ProtectedLink from "@/components/ui/protected-link";
import EmptySection from "@/components/ui/sections/empty";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import usePrivateRequest from "@/hooks/use-private-request";
import contractsApi from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";
import type { ContractListItem, ProductContractReviewListItem } from "@/types/contract";

const PAGE_SIZE = 25;

export default function ItemContractReviewsSection({ subject, code }: { subject: "product" | "material"; code: string }) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const [activePage, setActivePage] = useState(1);

  const params = {
    limit: PAGE_SIZE,
    page: activePage,
    sortBy: "-code",
  };

  const {
    data: paginatedContracts,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey:
      subject === "product"
        ? queryKeys.contracts.byProductList(code, params)
        : queryKeys.contracts.byMaterialList(code, params),
    queryFn: ({ signal }) =>
      subject === "product"
        ? contractsApi.listByProduct({ privateRequest, code, params, signal })
        : contractsApi.listByMaterial({ privateRequest, code, params, signal }),
    placeholderData: keepPreviousData,
    staleTime: staleTimes.contracts,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";
  const description =
    subject === "product"
      ? translate("Contract reviews that include this product.", "مراجعات العقود التي تتضمن هذا المنتج.")
      : translate("Contract reviews that include this material.", "مراجعات العقود التي تتضمن هذه المادة.");
  const emptyMessage =
    subject === "product"
      ? translate("No contract reviews include this product.", "لا توجد مراجعات عقود تتضمن هذا المنتج.")
      : translate("No contract reviews include this material.", "لا توجد مراجعات عقود تتضمن هذه المادة.");

  return (
    <section className="mt-4 flex flex-col gap-4">
      <div className="flex items-start gap-2.5">
        <div className="bg-haze-50 text-haze-600 flex h-10 w-10 items-center justify-center rounded-xl">
          <FileText size={16} />
        </div>
        <div className="flex flex-col gap-1">
          <h4 className="text-lg font-semibold text-gray-900">{translate("Contract Reviews", "مراجعات العقود")}</h4>
          <p className="text-xs text-gray-600">{description}</p>
        </div>
      </div>

      {isFetching ? (
        <LoadingSection message={translate("Loading contract reviews...", "جاري تحميل مراجعات العقود...")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading contract reviews", "خطأ في تحميل مراجعات العقود")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : paginatedContracts && paginatedContracts.data.length === 0 ? (
        <EmptySection message={emptyMessage} />
      ) : (
        paginatedContracts && (
          <>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <Table className="text-nowrap" verticalSpacing="xs" highlightOnHover>
                <Table.Thead className="bg-gray-50">
                  <Table.Tr>
                    <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                      {translate("Code", "الكود")}
                    </Table.Th>
                    <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                      {translate("Customer", "العميل")}
                    </Table.Th>
                    {subject === "product" && (
                      <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                        {translate("Dimension", "المقاس")}
                      </Table.Th>
                    )}
                    <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                      {translate("Legacy number", "رقم مراجعة العقد")}
                    </Table.Th>
                    <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                      {translate("Work order number", "رقم أمر الشغل")}
                    </Table.Th>
                    <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                      {translate("Contract date", "تاريخ العقد")}
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {paginatedContracts.data.map((contract) => (
                    <Table.Tr key={contract.id} className="text-gray-600">
                      <Table.Td className="font-semibold text-gray-800">
                        <div className="flex items-center gap-1.5">
                          <ProtectedLink
                            permission={PERMISSIONS.READ_CONTRACTS}
                            href={`/sales/contracts/${contract.id}`}
                            className="font-mono hover:underline"
                          >
                            {contract.code}
                          </ProtectedLink>
                          <CopyButton text={contract.code} />
                        </div>
                      </Table.Td>
                      <Table.Td>
                        <ProtectedLink
                          permission={PERMISSIONS.READ_CUSTOMERS}
                          href={`/sales/customers/${contract.customer.id}`}
                          className="hover:underline"
                        >
                          {contract.customer.name}
                        </ProtectedLink>
                      </Table.Td>
                      {subject === "product" && (
                        <Table.Td>
                          <ProductReviewDimensions review={contract} unit={translation.productDimensionUnit} />
                        </Table.Td>
                      )}
                      <Table.Td className="font-mono">
                        {contract.legacyNumber ? contract.legacyNumber : <EmptyValue />}
                      </Table.Td>
                      <Table.Td className="font-mono">
                        {contract.legacyWorkOrderNumber ? contract.legacyWorkOrderNumber : <EmptyValue />}
                      </Table.Td>
                      <Table.Td>{formatDateAndTime(contract.createdAt, locale)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </div>
            <PaginationHandler<ContractListItem | ProductContractReviewListItem>
              paginatedData={paginatedContracts}
              activePage={activePage}
              setActivePage={setActivePage}
            />
          </>
        )
      )}
    </section>
  );
}

function ProductReviewDimensions({
  review,
  unit,
}: {
  review: ContractListItem | ProductContractReviewListItem;
  unit: string;
}) {
  if (!("productDimensions" in review) || review.productDimensions.length === 0) return <EmptyValue />;

  return (
    <div className="flex flex-col gap-1">
      {review.productDimensions.map((dimension) => (
        <span key={dimension.id}>{formatDimensionLabel(dimension, unit)}</span>
      ))}
    </div>
  );
}
