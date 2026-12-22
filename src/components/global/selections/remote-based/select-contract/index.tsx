"use client";

/**
 * Searches contract reviews via contractsApi.list (`read_contracts`).
 * Cancelled contracts are omitted from options unless `includeCancelled` is set.
 */

import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import DataSelect, { GenericDataSelectProps } from "@/components/ui/data-select";
import useDebouncedState from "@/hooks/use-debounced-state";
import usePrivateRequest from "@/hooks/use-private-request";
import contractsApi from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";
import { useI18n } from "@/lib/i18n/hooks";
import type { ContractListItem } from "@/types/contract";

type SelectableContract = Pick<ContractListItem, "id" | "code" | "legacyNumber" | "cancelledAt"> & {
  customer: ContractListItem["customer"];
};

function formatContractLabel(contract: SelectableContract) {
  const numberPart = contract.legacyNumber?.trim() || contract.code;
  return `${numberPart} - ${contract.customer.name}`;
}

export type SelectContractProps = Omit<
  GenericDataSelectProps,
  "data" | "value" | "setValue" | "onChange" | "rightIcon"
> & {
  value: string | null;
  setValue: React.Dispatch<React.SetStateAction<string | null>>;
  onContractSelect?: (contract: SelectableContract | null) => void;
  includeCancelled?: boolean;
};

export default function SelectContract({
  value,
  setValue,
  onContractSelect,
  includeCancelled = false,
  searchable = true,
  clearable = true,
  ...props
}: SelectContractProps) {
  const { translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const { debouncedValue: debouncedSearch, setPendingValue: setSearch } = useDebouncedState("");
  const [selectedContract, setSelectedContract] = useState<SelectableContract | null>(null);

  const trimmedSearch = debouncedSearch.trim();
  const listParams = removeEmptyParams({ page: "1", limit: "20", keyword: trimmedSearch, sortBy: "-legacyNumber" });

  const contractsQuery = useQuery({
    queryKey: queryKeys.contracts.list(listParams),
    queryFn: ({ signal }) => contractsApi.list({ privateRequest, params: listParams, signal }),
    staleTime: staleTimes.contracts,
    placeholderData: keepPreviousData,
    enabled: trimmedSearch.length > 0,
  });

  const contracts = (trimmedSearch.length > 0 ? (contractsQuery.data?.data ?? []) : []).filter(
    (contract) => includeCancelled || !contract.cancelledAt,
  );

  useEffect(() => {
    if (!value) {
      setSelectedContract(null);
      return;
    }

    const fromResults = contracts.find((contract) => contract.id === value);
    if (fromResults) {
      setSelectedContract(fromResults);
      return;
    }

    if (selectedContract?.id === value) return;

    let cancelled = false;
    contractsApi
      .get({ privateRequest, id: value })
      .then((contract) => {
        if (cancelled) return;
        if (contract.cancelledAt && !includeCancelled) {
          setSelectedContract(null);
          setValue(null);
          onContractSelect?.(null);
          return;
        }
        setSelectedContract({
          id: contract.id,
          code: contract.code,
          legacyNumber: contract.legacyNumber,
          cancelledAt: contract.cancelledAt,
          customer: contract.customer,
        });
      })
      .catch(() => {
        if (!cancelled) setSelectedContract(null);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, contracts, includeCancelled]);

  const data = useMemo(() => {
    const byId = new Map<string, SelectableContract>();
    for (const contract of contracts) byId.set(contract.id, contract);
    if (selectedContract && (includeCancelled || !selectedContract.cancelledAt)) {
      byId.set(selectedContract.id, selectedContract);
    }
    return Array.from(byId.values()).map((contract) => ({
      value: contract.id,
      label: formatContractLabel(contract),
    }));
  }, [contracts, includeCancelled, selectedContract]);

  function handleChange(next: string | null) {
    setValue(next);
    if (!next) {
      setSelectedContract(null);
      onContractSelect?.(null);
      return;
    }

    const contract =
      contracts.find((item) => item.id === next) || (selectedContract?.id === next ? selectedContract : null);
    if (contract) {
      setSelectedContract(contract);
      onContractSelect?.(contract);
    } else onContractSelect?.(null);
  }

  function handleSearchChange(search: string) {
    const selectedLabel =
      selectedContract && selectedContract.id === value ? formatContractLabel(selectedContract) : null;
    if (selectedLabel && search === selectedLabel) return;
    setSearch(search);
  }

  return (
    <DataSelect
      {...props}
      value={value}
      setValue={handleChange as React.Dispatch<React.SetStateAction<string | null>>}
      data={data}
      searchable={searchable}
      clearable={clearable}
      onSearchChange={handleSearchChange}
      rightIcon={<FileText size={15} className="pointer-events-none text-gray-400" />}
      filter={({ options }) => options}
      nothingFoundMessage={
        !trimmedSearch
          ? translate("Type to search contract reviews", "اكتب للبحث عن مراجعات العقود")
          : contractsQuery.isFetching
            ? translate("Searching...", "جاري البحث...")
            : translate("No contract reviews found", "لا توجد مراجعات عقود")
      }
    />
  );
}
