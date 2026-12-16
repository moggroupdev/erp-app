"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@mantine/core";
import { Activity, CalendarRange, FileText, Package, Search, ShieldCheck, Tags, UserRound } from "lucide-react";
import ProductUnitsListPrintDocument from "@/components/documents/products/product-units-list-print-document";
import Modal from "@/components/ui/modal";
import PrintAppliedFiltersPanel, { type PrintFilterItem } from "@/components/ui/print-applied-filters-panel";
import PrintDocument from "@/components/ui/print-document";
import usePrivateRequest from "@/hooks/use-private-request";
import contractsApi from "@/lib/api/contracts";
import customersApi from "@/lib/api/customers";
import productsApi from "@/lib/api/products";
import productUnitsApi, { buildProductUnitsFilterParams, type ProductUnitsPrintFilters } from "@/lib/api/product-units";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getProductUnitStateLabel,
  isValidProductUnitState,
} from "@/lib/constants/enums/derived/product-unit-states";
import { getWarrantyStatusLabel, isValidWarrantyStatus } from "@/lib/constants/enums/derived/warranty-statuses";
import { staleTimes } from "@/lib/constants/stale-times";
import { formatDate } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";

function formatRange(from: string | null | undefined, to: string | null | undefined, locale: Locale) {
  const fromText = from ? formatDate(from, locale) : "";
  const toText = to ? formatDate(to, locale) : "";
  if (fromText && toText) return `${fromText} - ${toText}`;
  return fromText || toText;
}

export default function PrintProductUnitsModal({
  opened,
  close,
  filters = {},
}: {
  opened: boolean;
  close: () => void;
  filters?: ProductUnitsPrintFilters;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const printDate = formatDate(new Date(), locale);

  const [ignoreFilters, setIgnoreFilters] = useState(false);

  const appliedParams = buildProductUnitsFilterParams(filters);
  const hasFilters = Object.keys(appliedParams).length > 0;
  const printFilters = ignoreFilters ? {} : filters;
  const printQueryParams = {
    limit: "list-all-to-print",
    ...(ignoreFilters ? {} : appliedParams),
  };

  // Resolve readable names for entity filters, only while the modal is open.
  const { data: product } = useQuery({
    queryKey: queryKeys.products.detail(filters.productCode ?? ""),
    queryFn: ({ signal }) => productsApi.get({ privateRequest, code: filters.productCode!, signal }),
    staleTime: staleTimes.products,
    enabled: opened && !!filters.productCode,
  });
  const { data: customer } = useQuery({
    queryKey: queryKeys.customers.detail(filters.customerId ?? ""),
    queryFn: ({ signal }) => customersApi.get({ privateRequest, id: filters.customerId!, signal }),
    staleTime: staleTimes.customers,
    enabled: opened && !!filters.customerId,
  });
  const { data: contract } = useQuery({
    queryKey: queryKeys.contracts.detail(filters.contractId ?? ""),
    queryFn: ({ signal }) => contractsApi.get({ privateRequest, id: filters.contractId!, signal }),
    staleTime: staleTimes.contracts,
    enabled: opened && !!filters.contractId,
  });

  const receivedRange = formatRange(filters.customerReceivedFrom, filters.customerReceivedTo, locale);
  const warrantyRange = formatRange(filters.warrantyStartedFrom, filters.warrantyStartedTo, locale);

  const filterItems: PrintFilterItem[] = [
    filters.keyword ? { key: "keyword", label: translate("Search", "البحث"), value: filters.keyword, Icon: Search } : null,
    filters.productCode
      ? {
          key: "productCode",
          label: translate("Product", "المنتج"),
          value: product ? `${product.title} - ${product.code}` : filters.productCode,
          Icon: Package,
        }
      : null,
    filters.customerId
      ? {
          key: "customerId",
          label: translate("Customer", "العميل"),
          value: customer?.name ?? filters.customerId,
          Icon: UserRound,
        }
      : null,
    filters.contractId
      ? {
          key: "contractId",
          label: translate("Contract review", "مراجعة العقد"),
          value: contract ? contract.legacyNumber?.trim() || contract.code : filters.contractId,
          Icon: FileText,
        }
      : null,
    filters.state && isValidProductUnitState(filters.state)
      ? {
          key: "state",
          label: translate("Unit state", "حالة المعدّة"),
          value: getProductUnitStateLabel(filters.state, locale),
          Icon: Activity,
        }
      : null,
    filters.warrantyStatus && isValidWarrantyStatus(filters.warrantyStatus)
      ? {
          key: "warrantyStatus",
          label: translate("Warranty", "الضمان"),
          value: getWarrantyStatusLabel(filters.warrantyStatus, locale),
          Icon: ShieldCheck,
        }
      : null,
    receivedRange
      ? {
          key: "customerReceived",
          label: translate("Customer received", "استلام العميل"),
          value: receivedRange,
          Icon: CalendarRange,
        }
      : null,
    warrantyRange
      ? {
          key: "warrantyStarted",
          label: translate("Warranty start", "بداية الضمان"),
          value: warrantyRange,
          Icon: Tags,
        }
      : null,
  ].filter((item): item is PrintFilterItem => item !== null);

  const { data: unitsToPrint, refetch: fetchUnitsToPrint } = useQuery({
    queryKey: queryKeys.productUnits.list(printQueryParams),
    queryFn: ({ signal }) => productUnitsApi.listAllToPrint({ privateRequest, signal, filters: printFilters }),
    staleTime: staleTimes.productUnits,
    enabled: false,
  });

  function handleClose() {
    close();
    setTimeout(() => {
      setIgnoreFilters(false);
    }, 250);
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={translate("Print Product Units List", "طباعة قائمة المعدّات")}
    >
      <div className="flex flex-col gap-3">
        <p className="-mt-1 text-sm text-gray-500">
          {hasFilters && !ignoreFilters
            ? translate("The printed list will match the filters below.", "ستطابق القائمة المطبوعة الفلاتر أدناه.")
            : translate(
                "Print the full product units list, sorted by serial number.",
                "طباعة قائمة المعدّات كاملة، مرتبة حسب الرقم التسلسلي.",
              )}
        </p>

        <PrintAppliedFiltersPanel
          filterItems={filterItems}
          ignoreFilters={ignoreFilters}
          onIgnoreFiltersChange={setIgnoreFilters}
          ignoreLabel={translate(
            "Ignore applied filters and print all product units",
            "تجاهل الفلاتر المطبقة وطباعة كل المعدّات",
          )}
        />

        <PrintDocument
          title={translate(`Product Units List - ${printDate}`, `قائمة المعدّات - ${printDate}`)}
          buttonLabel={translate("Print", "طباعة")}
          paperWidth={297}
          paperHeight={210}
          paperMarginX={10}
          paperMarginTop={10}
          paperMarginBottom={14}
          onBeforePrint={async () => {
            await fetchUnitsToPrint();
          }}
          renderTrigger={({ onClick, loading, label, icon }) => (
            <Button
              onClick={onClick}
              leftSection={icon}
              color="dark"
              variant="light"
              radius="md"
              fullWidth
              disabled={loading}
            >
              {label}
            </Button>
          )}
        >
          {unitsToPrint && (
            <ProductUnitsListPrintDocument
              units={unitsToPrint}
              appliedFilters={ignoreFilters ? [] : filterItems.map(({ label, value }) => ({ label, value }))}
            />
          )}
        </PrintDocument>
      </div>
    </Modal>
  );
}
