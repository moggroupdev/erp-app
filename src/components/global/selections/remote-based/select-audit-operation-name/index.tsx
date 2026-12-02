"use client";

import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Workflow } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDebouncedState from "@/hooks/use-debounced-state";
import usePrivateRequest from "@/hooks/use-private-request";
import auditLogsApi from "@/lib/api/audit-logs";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import DataSelect, { GenericDataSelectProps } from "@/components/ui/data-select";

const NO_NAMES: string[] = [];

export type SelectAuditOperationNameProps = Omit<
  GenericDataSelectProps,
  "data" | "value" | "setValue" | "onChange" | "rightIcon" | "searchable" | "filter"
> & {
  value: string | null;
  setValue: React.Dispatch<React.SetStateAction<string | null>>;
};

/**
 * Picks an exact `operation_name` from the audit logs. Options come from
 * `GET /audit-logs/operation-names` with server-side keyword search.
 */
export default function SelectAuditOperationName({ value, setValue, ...props }: SelectAuditOperationNameProps) {
  const { translate } = useI18n();
  const privateRequest = usePrivateRequest();

  const { debouncedValue: debouncedSearch, setPendingValue: setSearch } = useDebouncedState("");
  const keyword = debouncedSearch.trim();

  const { data: names, isFetching } = useQuery({
    queryKey: queryKeys.auditLogs.operationNames(keyword),
    queryFn: ({ signal }) => auditLogsApi.operationNames({ privateRequest, keyword, signal }),
    staleTime: staleTimes.auditLogs,
    placeholderData: keepPreviousData,
  });

  const data = useMemo(() => {
    const list = names ?? NO_NAMES;
    // A value set from the row or details page may be outside the current search results; keep its label.
    const options = value && !list.includes(value) ? [value, ...list] : list;
    return options.map((name) => ({ value: name, label: name }));
  }, [names, value]);

  function handleSearchChange(search: string) {
    // Mantine copies the selected label into the search box; that is not a new keyword.
    if (value && search === value) return;
    setSearch(search);
  }

  return (
    <DataSelect
      {...props}
      value={value}
      setValue={setValue}
      data={data}
      searchable
      clearable
      onSearchChange={handleSearchChange}
      rightIcon={<Workflow size={15} className="pointer-events-none text-gray-400" />}
      // Server already filters by keyword; skip client-side label matching.
      filter={({ options }) => options}
      nothingFoundMessage={
        isFetching
          ? translate("Searching...", "جاري البحث...")
          : translate("No operations found", "لا توجد عمليات")
      }
    />
  );
}
