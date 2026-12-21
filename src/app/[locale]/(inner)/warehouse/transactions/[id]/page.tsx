"use client";

import ProtectedLink from "@/components/ui/protected-link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Table } from "@mantine/core";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useHasPermission from "@/hooks/use-has-permission";
import useMaterialCategories from "@/hooks/reference/use-material-categories";
import inventoryTransactionsApi from "@/lib/api/inventory-transactions";
import supplierInvoicesApi from "@/lib/api/supplier-invoices";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatEnteredQuantityForDisplay } from "@/lib/helpers/format-quantity";
import { resolveDisplayUnit, toDisplayUnitPrice } from "@/lib/helpers/unit-conversion";
import LayoutBox from "@/components/ui/layout-box";
import UnitToggle from "@/components/ui/unit-toggle";
import RefetchButton from "@/components/ui/refetch-button";
import ActionsMenu from "@/components/ui/actions-menu";
import PrintDocument from "@/components/ui/print-document";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import CopyButton from "@/components/ui/copy-button";
import OrderInvoicesSection from "@/components/global/sections/order-invoices";
import InventoryTransactionPrintDocument, {
  getInventoryTransactionPermitTitle,
} from "@/components/documents/warehouse/inventory-transaction-print-document";
import TransactionDetails from "./components/transaction-details";

const PAGE_TITLE = { en: "Transaction Details", ar: "تفاصيل الإذن" };

const INVOICES_LIMIT = 100;

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const { id } = useParams<{ id: string }>();
  const privateRequest = usePrivateRequest();
  const { helpers } = useMaterialCategories();
  const canReadSupplierInvoices = useHasPermission(PERMISSIONS.READ_SUPPLIER_INVOICES);

  function getMainCategoryTitle(subCategoryId: string | undefined) {
    if (!subCategoryId) return null;
    const sub = helpers.getMaterialCategorySubById(subCategoryId);
    const main = sub ? helpers.getMaterialCategoryMainById(sub.mainCategoryId) : null;
    return main?.title || null;
  }

  const {
    data: transaction,
    isFetching: isTransactionFetching,
    error,
    refetch: refetchTransaction,
  } = useQuery({
    queryKey: queryKeys.inventoryTransactions.detail(id),
    queryFn: ({ signal }) => inventoryTransactionsApi.get({ privateRequest, id, signal }),
    staleTime: staleTimes.inventoryTransactions,
  });

  const materialPurchaseOrderId = transaction?.materialPurchaseReceipt?.materialPurchaseOrder.id;
  const invoicesParams = {
    materialPurchaseOrderId: materialPurchaseOrderId || "",
    limit: INVOICES_LIMIT,
    sortBy: "-issuedAt",
  };

  const {
    data: paginatedInvoices,
    isFetching: isInvoicesFetching,
    error: invoicesError,
    refetch: refetchInvoices,
  } = useQuery({
    queryKey: queryKeys.supplierInvoices.list(invoicesParams),
    queryFn: ({ signal }) => supplierInvoicesApi.list({ privateRequest, params: invoicesParams, signal }),
    staleTime: staleTimes.supplierInvoices,
    enabled: canReadSupplierInvoices && !!materialPurchaseOrderId,
  });

  const isFetching = isTransactionFetching || (canReadSupplierInvoices && !!materialPurchaseOrderId && isInvoicesFetching);

  function refetch() {
    refetchTransaction();
    if (canReadSupplierInvoices && materialPurchaseOrderId) refetchInvoices();
  }

  const errorMessage = error ? getErrorMessage(locale, error) : "";

  useDocumentTitle(
    `${transaction?.code || translate(PAGE_TITLE.en, PAGE_TITLE.ar)} | ${translate("Inventory Transactions", "حركات المخزون")}`,
  );

  return (
    <LayoutBox
      header={{
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        backLink: true,
        sideElements: (
          <div className="flex items-center gap-3">
            <RefetchButton isFetching={isFetching} onRefetch={refetch} variant="default" />
            <ActionsMenu>
              {transaction && (
                <PrintDocument
                  title={`${getInventoryTransactionPermitTitle(transaction.transactionType, translate)} - ${transaction.legacyNumber || transaction.code}`}
                  buttonLabel={translate("Print transaction", "طباعة الإذن")}
                  buttonType="menu"
                  paperWidth={210}
                  paperHeight={297}
                  paperMarginX={12}
                  paperMarginTop={12}
                  paperMarginBottom={14}
                >
                  <InventoryTransactionPrintDocument
                    transaction={transaction}
                    getMainCategoryTitle={getMainCategoryTitle}
                    invoices={paginatedInvoices?.data}
                  />
                </PrintDocument>
              )}
            </ActionsMenu>
          </div>
        ),
      }}
    >
      {isTransactionFetching ? (
        <LoadingSection message={translate("Loading transaction data", "جاري تحميل بيانات الحركة")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("An error occurred while loading transaction data", "حدث خطأ أثناء تحميل بيانات الحركة")}
          errorMessage={errorMessage}
          button={{ text: translate("Retry", "إعادة المحاولة"), onClick: () => refetchTransaction() }}
        />
      ) : (
        transaction && (
          <>
            <TransactionDetails transaction={transaction} />

            <section className="mt-4 flex flex-col gap-4">
              <h4 className="text-lg font-semibold text-gray-900">{translate("Items", "البنود")}</h4>

              {transaction.items.length === 0 ? (
                <EmptySection message={translate("No items in this transaction", "لا توجد بنود في هذه الحركة")} />
              ) : (
                <div className="overflow-x-auto">
                  <Table className="text-nowrap" verticalSpacing="xs" highlightOnHover>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>{translate("Material", "المادة")}</Table.Th>
                        <Table.Th>{translate("Code", "الكود")}</Table.Th>
                        <Table.Th>{translate("Category", "الفئة")}</Table.Th>
                        <Table.Th>{translate("Unit", "الوحدة")}</Table.Th>
                        <Table.Th>{translate("Quantity", "الكمية")}</Table.Th>
                        <Table.Th>
                          {translate(`Unit Price (${translation.currency})`, `سعر الوحدة (${translation.currency})`)}
                        </Table.Th>
                        <Table.Th>
                          {translate(`Subtotal (${translation.currency})`, `المجموع الفرعي (${translation.currency})`)}
                        </Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {transaction.items.map((item) => {
                        const subtotal = Number(item.quantity) * Number(item.unitPrice);
                        const selectedFactor = resolveDisplayUnit(
                          item.unitOfMeasurementSelected,
                          item.material.unitOfMeasurement,
                          item.material.unitConversions,
                        ).factor;
                        const baseUnitPrice =
                          selectedFactor === 0 ? Number(item.unitPrice) : Number(item.unitPrice) / selectedFactor;

                        return (
                          <UnitToggle
                            key={`${item.id}:${item.unitOfMeasurementSelected}`}
                            baseUnit={item.material.unitOfMeasurement}
                            unitConversions={item.material.unitConversions}
                            defaultUnit={item.unitOfMeasurementSelected}
                          >
                            {({ unit, factor, toggleButton }) => (
                              <Table.Tr className="text-gray-600">
                                <Table.Td className="font-semibold text-gray-800">
                                  <ProtectedLink
                                    permission={PERMISSIONS.READ_MATERIALS}
                                    href={`/warehouse/materials/${item.material.code}`}
                                    className="hover:underline"
                                  >
                                    {item.material.title}
                                  </ProtectedLink>
                                </Table.Td>
                                <Table.Td>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono">{item.material.code}</span>
                                    <CopyButton text={item.material.code} />
                                  </div>
                                </Table.Td>
                                <Table.Td>{getMainCategoryTitle(item.material.subCategoryId) || "-"}</Table.Td>
                                <Table.Td>
                                  <div className="flex items-center gap-1">
                                    {getMaterialUnitLabel(unit, locale)}
                                    {toggleButton}
                                  </div>
                                </Table.Td>
                                <Table.Td>
                                  {formatEnteredQuantityForDisplay(
                                    item.quantity,
                                    item.unitOfMeasurementSelected,
                                    unit,
                                    item.material,
                                  )}
                                </Table.Td>
                                <Table.Td>{formatMoney(toDisplayUnitPrice(baseUnitPrice, factor))}</Table.Td>
                                <Table.Td className="font-semibold text-gray-800">{formatMoney(subtotal)}</Table.Td>
                              </Table.Tr>
                            )}
                          </UnitToggle>
                        );
                      })}
                    </Table.Tbody>
                    <Table.Tfoot className="bg-gray-50">
                      <Table.Tr className="h-10 border-t border-b-0! border-gray-200 text-gray-700">
                        <Table.Th colSpan={6}>{translate("Total", "الإجمالي")}</Table.Th>
                        <Table.Th>
                          {formatMoney(
                            transaction.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitPrice), 0),
                          )}
                        </Table.Th>
                      </Table.Tr>
                    </Table.Tfoot>
                  </Table>
                </div>
              )}
            </section>

            {canReadSupplierInvoices && materialPurchaseOrderId && (
              <OrderInvoicesSection
                invoices={paginatedInvoices?.data}
                isFetching={isInvoicesFetching}
                errorMessage={invoicesError ? getErrorMessage(locale, invoicesError) : null}
                onRetry={() => refetchInvoices()}
              />
            )}
          </>
        )
      )}
    </LayoutBox>
  );
}
