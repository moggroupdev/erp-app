"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Checkbox, NumberInput, Table, TextInput } from "@mantine/core";
import DataSelect from "@/components/ui/data-select";
import DatePickerInput from "@/components/ui/date-picker-input";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import LoadingSection from "@/components/ui/sections/loading";
import useDebouncedState from "@/hooks/use-debounced-state";
import usePrivateRequest from "@/hooks/use-private-request";
import productionPlansApi from "@/lib/api/production-plans";
import { queryKeys } from "@/lib/api/query-keys";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import { staleTimes } from "@/lib/constants/stale-times";
import { dateOnlyToTwoPmIso } from "@/lib/helpers/datetime-picker";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n } from "@/lib/i18n/hooks";

export default function AddBatchModal({
  opened,
  department,
  onClose,
}: {
  opened: boolean;
  department: ProductionSubDepartment;
  onClose: () => void;
}) {
  const { locale, translate } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const { debouncedValue: keyword, setPendingValue: setKeyword } = useDebouncedState("");
  const [contractId, setContractId] = useState<string | null>(null);
  const [deliveryDate, setDeliveryDate] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [selectedUnits, setSelectedUnits] = useState<Set<string>>(new Set());
  const [materialQty, setMaterialQty] = useState<Record<string, number | "">>({});
  const [error, setError] = useState("");

  const contractsQuery = useQuery({
    queryKey: queryKeys.productionPlans.contracts(keyword.trim()),
    queryFn: ({ signal }) => productionPlansApi.lookupContracts({ privateRequest, keyword: keyword.trim(), signal }),
    enabled: opened,
    staleTime: staleTimes.productionPlans,
  });

  const eligibleQuery = useQuery({
    queryKey: queryKeys.productionPlans.eligible(department, contractId ?? ""),
    queryFn: ({ signal }) =>
      productionPlansApi.getEligible({ privateRequest, department, contractId: contractId!, signal }),
    enabled: opened && !!contractId,
    staleTime: staleTimes.productionPlans,
  });

  useEffect(() => {
    if (!opened) {
      setContractId(null);
      setDeliveryDate(null);
      setNotes("");
      setSelectedUnits(new Set());
      setMaterialQty({});
      setError("");
    }
  }, [opened]);

  useEffect(() => {
    const eligible = eligibleQuery.data;
    if (!eligible) return;
    setSelectedUnits(new Set(eligible.units.map((unit) => unit.id)));
    setMaterialQty(
      Object.fromEntries(eligible.materials.map((line) => [line.contractItemId, line.remainingQuantity])),
    );
  }, [eligibleQuery.data]);

  const contractOptions = useMemo(
    () =>
      (contractsQuery.data ?? []).map((contract) => ({
        value: contract.id,
        label: `${contract.reviewNumber} - ${contract.customerName}`,
      })),
    [contractsQuery.data],
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!contractId || !eligibleQuery.data) {
        throw new Error(translate("Select a contract review.", "اختر مراجعة عقد."));
      }
      const materialItems = eligibleQuery.data.materials
        .map((line) => ({
          contractItemId: line.contractItemId,
          quantity: Number(materialQty[line.contractItemId] || 0),
          unitOfMeasurementSelected: line.unitOfMeasurementSelected,
          notes: null,
        }))
        .filter((line) => line.quantity > 0);
      const unitIds = [...selectedUnits];
      if (unitIds.length === 0 && materialItems.length === 0) {
        throw new Error(
          translate(
            "Select at least one product unit or manufactured-material quantity.",
            "اختر وحدة منتج واحدة أو كمية مادة مصنّعة واحدة على الأقل.",
          ),
        );
      }
      return await productionPlansApi.createBatch({
        privateRequest,
        dto: {
          department,
          contractId,
          plannedDeliveryDate: dateOnlyToTwoPmIso(deliveryDate),
          currentAction: null,
          notes: notes.trim() || null,
          unitIds,
          materialItems,
        },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.productionPlans.all });
      onClose();
    },
    onError: (err) => setError(getErrorMessage(locale, err)),
  });

  return (
    <Modal opened={opened} onClose={onClose} title={translate("Add batch", "إضافة دفعة")} size="90%">
      <div className="flex max-h-[75vh] flex-col gap-3 overflow-auto text-xs">
        {error ? <ErrorAlert error={error} /> : null}
        <DataSelect
          label={translate("Contract review", "مراجعة العقد")}
          placeholder={translate("Search", "ابحث")}
          data={contractOptions}
          value={contractId}
          setValue={setContractId}
          searchable
          onSearchChange={setKeyword}
          filter={({ options }) => options}
          nothingFoundMessage={
            contractsQuery.isFetching
              ? translate("Searching...", "جاري البحث...")
              : translate("No contract reviews found", "لا توجد مراجعات عقود")
          }
          size="xs"
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <DatePickerInput
            label={translate("Delivery date", "تاريخ التسليم")}
            placeholder={translate("Select date", "اختر التاريخ")}
            value={deliveryDate}
            onChange={setDeliveryDate}
            size="xs"
          />
          <TextInput
            label={translate("Notes", "ملاحظات")}
            placeholder={translate("Enter notes", "أدخل الملاحظات")}
            value={notes}
            onChange={(event) => setNotes(event.currentTarget.value)}
            size="xs"
          />
        </div>

        {eligibleQuery.isFetching ? <LoadingSection /> : null}

        {eligibleQuery.error ? (
          <ErrorAlert error={getErrorMessage(locale, eligibleQuery.error)} />
        ) : null}

        {eligibleQuery.data ? (
          <>
            {eligibleQuery.data.units.length > 0 ? (
              <Table className="text-xs" horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th className="w-10" />
                    <Table.Th>{translate("Serial", "المسلسل")}</Table.Th>
                    <Table.Th>{translate("Product", "المنتج")}</Table.Th>
                    <Table.Th>{translate("Category", "الفئة")}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {eligibleQuery.data.units.map((unit) => (
                    <Table.Tr key={unit.id}>
                      <Table.Td>
                        <Checkbox
                          size="xs"
                          checked={selectedUnits.has(unit.id)}
                          onChange={(event) => {
                            const checked = event.currentTarget.checked;
                            setSelectedUnits((current) => {
                              const next = new Set(current);
                              if (checked) next.add(unit.id);
                              else next.delete(unit.id);
                              return next;
                            });
                          }}
                        />
                      </Table.Td>
                      <Table.Td className="font-mono">{unit.serialNumber}</Table.Td>
                      <Table.Td>{unit.productTitle}</Table.Td>
                      <Table.Td>{unit.categoryTitle}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            ) : null}

            {eligibleQuery.data.units.length === 0 && eligibleQuery.data.materials.length === 0 ? (
              <p className="text-xs text-gray-500">
                {translate(
                  "No remaining manufactured units or manufactured-material quantities for this department.",
                  "لا توجد وحدات مصنّعة أو كميات مواد مصنّعة متبقية لهذا القسم.",
                )}
              </p>
            ) : null}

            {eligibleQuery.data.materials.length > 0 ? (
              <Table className="text-xs" horizontalSpacing="xs" verticalSpacing={4} withColumnBorders>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{translate("Material", "المادة")}</Table.Th>
                    <Table.Th>{translate("Remaining", "المتبقي")}</Table.Th>
                    <Table.Th>{translate("Plan quantity", "كمية التخطيط")}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {eligibleQuery.data.materials.map((line) => (
                    <Table.Tr key={line.contractItemId}>
                      <Table.Td>{line.materialTitle}</Table.Td>
                      <Table.Td>
                        {line.remainingQuantity} {getMaterialUnitLabel(line.unitOfMeasurementSelected, locale)}
                      </Table.Td>
                      <Table.Td>
                        <NumberInput
                          size="xs"
                          min={0}
                          max={line.remainingQuantity}
                          placeholder={translate("Enter quantity", "أدخل الكمية")}
                          value={materialQty[line.contractItemId] ?? ""}
                          onChange={(value) =>
                            setMaterialQty((current) => ({
                              ...current,
                              [line.contractItemId]: value === "" ? "" : Number(value),
                            }))
                          }
                        />
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            ) : null}
          </>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button size="xs" variant="default" onClick={onClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <Button size="xs" color="haze" loading={createMutation.isPending} onClick={() => createMutation.mutate()}>
            {translate("Add batch", "إضافة دفعة")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
