"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Checkbox, NumberInput, Table, Textarea, TextInput } from "@mantine/core";
import { ArrowLeft, Boxes, ClipboardList, Package } from "lucide-react";
import SelectContract from "@/components/global/selections/remote-based/select-contract";
import DatePickerInput from "@/components/ui/date-picker-input";
import DataSelect from "@/components/ui/data-select";
import ErrorAlert from "@/components/ui/error-alert";
import EmptySection from "@/components/ui/sections/empty";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import NoResultsSection from "@/components/ui/sections/no-results";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useUnsavedChangesWarning from "@/hooks/use-unsaved-changes-warning";
import contractsApi from "@/lib/api/contracts";
import customerReturnsApi from "@/lib/api/customer-returns";
import { queryKeys } from "@/lib/api/query-keys";
import { getSalesLineKind, getSalesLineKindLabel, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import {
  getMaterialUnitLabel,
  getMaterialUnitSelectOptions,
  type MaterialUnit,
} from "@/lib/constants/enums/material-units";
import { staleTimes } from "@/lib/constants/stale-times";
import { dateOnlyToTwoPmIso, toDatePickerValue } from "@/lib/helpers/datetime-picker";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { resolveDisplayUnit, toBaseQuantity, toDisplayQuantity } from "@/lib/helpers/unit-conversion";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type {
  CreateCustomerReturnDto,
  CustomerReturnDetailed,
  CustomerReturnable,
  UpdateCustomerReturnDto,
} from "@/types/customer-return";
import type { MaterialUnitConversionSummary } from "@/types/material";
import { receptionVoucherLabel } from "../helpers";

const REMAINING_EPSILON = 1e-9;
const UNSTYLED_INPUT_STYLES = {
  input: { minHeight: 20, height: 20, lineHeight: "20px", padding: 0, fontSize: 14 },
} as const;

type ProductUnitDraft = {
  customerReceptionItemId: string;
  productUnitId: string;
  serialNumber: string;
  receptionId: string;
  receptionLabel: string;
  receivedAt: string;
  selected: boolean;
  notes: string;
};

type ProductLineDraft = {
  contractItemId: string;
  title: string | null;
  product: CustomerReturnable["items"][number]["product"];
  productDimension: CustomerReturnable["items"][number]["productDimension"];
  units: ProductUnitDraft[];
};

type MaterialLineDraft = {
  customerReceptionMaterialItemId: string;
  receptionId: string;
  receptionLabel: string;
  receivedAt: string;
  title: string | null;
  materialCode: string;
  materialTitle: string;
  materialType: CustomerReturnable["materialItems"][number]["material"]["materialType"];
  kind: typeof SALES_LINE_KINDS.MATERIAL | typeof SALES_LINE_KINDS.SUPPLIED_PRODUCT;
  baseUnit: MaterialUnit;
  unitConversions: MaterialUnitConversionSummary[];
  lineUnit: MaterialUnit;
  remainingInLineUnit: number;
  unitOfMeasurementSelected: MaterialUnit;
  quantity: number | "";
  notes: string;
};

function draftQuantity(value: number | ""): number {
  return typeof value === "number" ? value : 0;
}

function remainingInUnit(
  remainingInLineUnit: number,
  lineUnit: MaterialUnit,
  selectedUnit: MaterialUnit,
  item: Pick<MaterialLineDraft, "baseUnit" | "unitConversions">,
) {
  const fromBase = resolveDisplayUnit(lineUnit, item.baseUnit, item.unitConversions).factor;
  const toBase = resolveDisplayUnit(selectedUnit, item.baseUnit, item.unitConversions).factor;
  const remainingBase = toBaseQuantity(remainingInLineUnit, fromBase);
  return toDisplayQuantity(remainingBase, toBase);
}

function buildProductLines(
  returnable: CustomerReturnable,
  selectedIds: Set<string>,
  notesByReceptionItemId: Map<string, string | null>,
): ProductLineDraft[] {
  const groups = new Map<string, ProductLineDraft>();

  for (const item of returnable.items) {
    const unit: ProductUnitDraft = {
      customerReceptionItemId: item.customerReceptionItemId,
      productUnitId: item.productUnitId,
      serialNumber: item.serialNumber,
      receptionId: item.reception.id,
      receptionLabel: receptionVoucherLabel(item.reception),
      receivedAt: item.reception.receivedAt,
      selected: selectedIds.has(item.customerReceptionItemId),
      notes: notesByReceptionItemId.get(item.customerReceptionItemId) ?? "",
    };

    const existing = groups.get(item.contractItemId);
    if (existing) {
      existing.units.push(unit);
      continue;
    }

    groups.set(item.contractItemId, {
      contractItemId: item.contractItemId,
      title: item.title,
      product: item.product,
      productDimension: item.productDimension,
      units: [unit],
    });
  }

  return Array.from(groups.values());
}

function collectReceptionOptions(productLines: ProductLineDraft[], materialLines: MaterialLineDraft[]) {
  const options = new Map<string, string>();

  for (const line of productLines) {
    for (const unit of line.units) {
      options.set(unit.receptionId, unit.receptionLabel);
    }
  }

  for (const line of materialLines) {
    options.set(line.receptionId, line.receptionLabel);
  }

  return Array.from(options, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
}

function matchesReceptionFilter(receptionId: string, receptionFilterId: string | null) {
  return !receptionFilterId || receptionId === receptionFilterId;
}

function buildMaterialLines(
  returnable: CustomerReturnable,
  existingByReceptionItemId: Map<
    string,
    { quantity: number; unitOfMeasurementSelected: MaterialUnit; notes: string | null }
  >,
): MaterialLineDraft[] {
  return returnable.materialItems
    .map((item) => {
      const kind = getSalesLineKind(LINE_ITEM_TYPES.MATERIAL, item.material.materialType);
      if (kind === SALES_LINE_KINDS.PRODUCT) return null;

      const existing = existingByReceptionItemId.get(item.customerReceptionMaterialItemId);
      return {
        customerReceptionMaterialItemId: item.customerReceptionMaterialItemId,
        receptionId: item.reception.id,
        receptionLabel: receptionVoucherLabel(item.reception),
        receivedAt: item.reception.receivedAt,
        title: item.title,
        materialCode: item.material.code,
        materialTitle: item.material.title,
        materialType: item.material.materialType,
        kind,
        baseUnit: item.material.unitOfMeasurement,
        unitConversions: item.material.unitConversions ?? [],
        lineUnit: item.unitOfMeasurementSelected,
        remainingInLineUnit: item.remainingQuantity,
        unitOfMeasurementSelected: existing?.unitOfMeasurementSelected ?? item.unitOfMeasurementSelected,
        quantity: existing ? existing.quantity : ("" as const),
        notes: existing?.notes ?? "",
      } satisfies MaterialLineDraft;
    })
    .filter((line): line is MaterialLineDraft => line != null);
}

export default function ReturnForm({
  mode,
  returnId,
  initialContractId,
}: {
  mode: "create" | "edit";
  returnId?: string;
  initialContractId?: string | null;
}) {
  const { locale, translate, translation } = useI18n();
  const router = useRouter();
  const getLocalizedHref = useLocaleHref();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();

  const isEdit = mode === "edit";
  const pageTitle = isEdit
    ? { en: "Edit return voucher", ar: "تعديل سند الارتجاع" }
    : { en: "Create return voucher", ar: "إنشاء سند ارتجاع" };
  const pageTitleLabel = translate(pageTitle.en, pageTitle.ar);

  useDocumentTitle(pageTitleLabel, "dashboard");

  const [contractId, setContractId] = useState<string | null>(initialContractId ?? null);
  const [returnedAt, setReturnedAt] = useState<string | null>(toDatePickerValue(new Date()));
  const [notes, setNotes] = useState("");
  const [productLines, setProductLines] = useState<ProductLineDraft[]>([]);
  const [materialLines, setMaterialLines] = useState<MaterialLineDraft[]>([]);
  const [linesSeededForContractId, setLinesSeededForContractId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);
  const [receptionFilterId, setReceptionFilterId] = useState<string | null>(null);

  const contractLocked = isEdit || !!initialContractId;

  const returnQuery = useQuery({
    queryKey: queryKeys.customerReturns.detail(returnId ?? ""),
    queryFn: ({ signal }) => customerReturnsApi.get({ privateRequest, id: returnId!, signal }),
    staleTime: staleTimes.customerReturns,
    enabled: isEdit && !!returnId,
  });

  const effectiveContractId = isEdit ? (returnQuery.data?.contractId ?? null) : contractId;

  const contractQuery = useQuery({
    queryKey: queryKeys.contracts.detail(effectiveContractId ?? ""),
    queryFn: ({ signal }) => contractsApi.get({ privateRequest, id: effectiveContractId!, signal }),
    staleTime: staleTimes.contracts,
    enabled: !!effectiveContractId,
  });

  const returnableQuery = useQuery({
    queryKey: queryKeys.customerReturns.returnable(effectiveContractId ?? "", isEdit ? returnId : null),
    queryFn: ({ signal }) =>
      customerReturnsApi.getReturnable({
        privateRequest,
        contractId: effectiveContractId!,
        excludeReturnId: isEdit ? returnId : undefined,
        signal,
      }),
    staleTime: staleTimes.customerReturns,
    enabled: !!effectiveContractId && (!isEdit || !!returnQuery.data),
  });

  useEffect(() => {
    if (!isEdit || !returnQuery.data || linesSeededForContractId) return;
    const customerReturn = returnQuery.data;
    setContractId(customerReturn.contractId);
    setReturnedAt(toDatePickerValue(customerReturn.returnedAt));
    setNotes(customerReturn.notes ?? "");
  }, [isEdit, returnQuery.data, linesSeededForContractId]);

  useEffect(() => {
    const returnable = returnableQuery.data;
    if (!returnable || !effectiveContractId) return;
    if (linesSeededForContractId === effectiveContractId) return;
    if (isEdit && (!returnQuery.data || returnQuery.data.contractId !== effectiveContractId)) return;

    const customerReturn = isEdit ? returnQuery.data : null;
    const selectedIds = new Set((customerReturn?.items ?? []).map((item) => item.customerReceptionItemId));
    const notesByReceptionItemId = new Map(
      (customerReturn?.items ?? []).map((item) => [item.customerReceptionItemId, item.notes] as const),
    );
    const existingByReceptionItemId = new Map(
      (customerReturn?.materialItems ?? []).map((item) => [
        item.customerReceptionMaterialItemId,
        {
          quantity: item.quantity,
          unitOfMeasurementSelected: item.unitOfMeasurementSelected,
          notes: item.notes,
        },
      ]),
    );

    const nextProductLines = buildProductLines(returnable, selectedIds, notesByReceptionItemId);
    const nextMaterialLines = buildMaterialLines(returnable, existingByReceptionItemId);

    setProductLines(nextProductLines);
    setMaterialLines(nextMaterialLines);
    setReceptionFilterId(null);
    setLinesSeededForContractId(effectiveContractId);
    setInitialSnapshot(
      JSON.stringify({
        contractId: effectiveContractId,
        returnedAt: isEdit ? toDatePickerValue(customerReturn!.returnedAt) : toDatePickerValue(new Date()),
        notes: isEdit ? (customerReturn?.notes ?? "") : "",
        productLines: nextProductLines,
        materialLines: nextMaterialLines,
      }),
    );
  }, [effectiveContractId, isEdit, linesSeededForContractId, returnQuery.data, returnableQuery.data]);

  useEffect(() => {
    if (isEdit || !contractId) return;
    if (linesSeededForContractId && linesSeededForContractId !== contractId) {
      setProductLines([]);
      setMaterialLines([]);
      setReceptionFilterId(null);
      setLinesSeededForContractId(null);
      setInitialSnapshot(null);
    }
  }, [contractId, isEdit, linesSeededForContractId]);

  const mutation = useMutation({
    mutationFn: async () => {
      const items = productLines.flatMap((line) =>
        line.units
          .filter((unit) => unit.selected)
          .map((unit) => ({
            customerReceptionItemId: unit.customerReceptionItemId,
            notes: unit.notes.trim() || null,
          })),
      );

      const materialItems = materialLines
        .filter((line) => draftQuantity(line.quantity) > 0)
        .map((line) => ({
          customerReceptionMaterialItemId: line.customerReceptionMaterialItemId,
          quantity: draftQuantity(line.quantity),
          unitOfMeasurementSelected: line.unitOfMeasurementSelected,
          notes: line.notes.trim() || null,
        }));

      if (isEdit) {
        const dto: UpdateCustomerReturnDto = {
          returnedAt: dateOnlyToTwoPmIso(returnedAt)!,
          notes: notes.trim() || null,
          items,
          materialItems,
        };
        return await customerReturnsApi.update({ privateRequest, id: returnId!, dto });
      }

      const dto: CreateCustomerReturnDto = {
        contractId: contractId!,
        returnedAt: dateOnlyToTwoPmIso(returnedAt)!,
        notes: notes.trim() || null,
        items,
        materialItems,
      };
      return await customerReturnsApi.create({ privateRequest, dto });
    },
    onSuccess: async (saved: CustomerReturnDetailed) => {
      setSubmitted(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.customerReturns.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.customerReceptions.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.contracts.detail(saved.contractId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.productUnits.all }),
      ]);
      router.push(getLocalizedHref(`/fulfillment/returns/${saved.id}`));
    },
  });

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        contractId: effectiveContractId,
        returnedAt,
        notes,
        productLines,
        materialLines,
      }),
    [effectiveContractId, materialLines, notes, productLines, returnedAt],
  );

  const isDirty = !!initialSnapshot && currentSnapshot !== initialSnapshot;
  const [confirmNavigation, unsavedChangesModal] = useUnsavedChangesWarning(isDirty && !submitted);

  const receptionOptions = useMemo(
    () => collectReceptionOptions(productLines, materialLines),
    [productLines, materialLines],
  );
  const activeReceptionFilterId =
    receptionFilterId && receptionOptions.some((option) => option.value === receptionFilterId)
      ? receptionFilterId
      : null;
  const showReceptionFilter = receptionOptions.length > 1;

  const visibleProductLines = productLines
    .map((line) => ({
      ...line,
      units: line.units.filter((unit) => matchesReceptionFilter(unit.receptionId, activeReceptionFilterId)),
    }))
    .filter((line) => line.units.length > 0);
  const suppliedLines = materialLines.filter((line) => line.kind === SALES_LINE_KINDS.SUPPLIED_PRODUCT);
  const warehouseMaterialLines = materialLines.filter((line) => line.kind === SALES_LINE_KINDS.MATERIAL);
  const visibleSuppliedLines = suppliedLines.filter((line) =>
    matchesReceptionFilter(line.receptionId, activeReceptionFilterId),
  );
  const visibleWarehouseMaterialLines = warehouseMaterialLines.filter((line) =>
    matchesReceptionFilter(line.receptionId, activeReceptionFilterId),
  );
  const hasVisibleReturnable =
    visibleProductLines.length > 0 || visibleSuppliedLines.length > 0 || visibleWarehouseMaterialLines.length > 0;

  const hasAnyReturnable = productLines.some((line) => line.units.length > 0) || materialLines.length > 0;

  const errorMessage = validationError || (mutation.error ? getErrorMessage(locale, mutation.error) : "");

  const isBootstrapping =
    (isEdit && returnQuery.isFetching && !returnQuery.data) ||
    (!!effectiveContractId &&
      ((contractQuery.isFetching && !contractQuery.data) || (returnableQuery.isFetching && !returnableQuery.data)));

  function handleContractChange(next: string | null) {
    setContractId(next);
    setValidationError("");
    setReceptionFilterId(null);
    if (next !== linesSeededForContractId) {
      setProductLines([]);
      setMaterialLines([]);
      setLinesSeededForContractId(null);
      setInitialSnapshot(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError("");

    if (!effectiveContractId) {
      return setValidationError(translate("Select a contract review.", "اختر مراجعة عقد."));
    }

    if (!returnedAt || !dateOnlyToTwoPmIso(returnedAt)) {
      return setValidationError(translate("Select a return date.", "اختر تاريخ الارتجاع."));
    }

    if (!hasAnyReturnable) {
      return setValidationError(
        translate(
          "This contract review has nothing left to return.",
          "مراجعة العقد هذه لا تحتوي على بنود متبقية للارتجاع.",
        ),
      );
    }

    let selectedUnitCount = 0;
    const selectedReceivedDates: string[] = [];
    for (const line of productLines) {
      for (const unit of line.units) {
        if (unit.selected) {
          selectedUnitCount += 1;
          selectedReceivedDates.push(unit.receivedAt);
        }
      }
    }

    let materialLineCount = 0;
    for (const line of materialLines) {
      const qty = draftQuantity(line.quantity);
      if (qty < 0) {
        return setValidationError(
          translate(
            `Quantity for ${line.materialTitle} cannot be negative.`,
            `كمية ${line.materialTitle} لا يمكن أن تكون سالبة.`,
          ),
        );
      }
      const remaining = remainingInUnit(line.remainingInLineUnit, line.lineUnit, line.unitOfMeasurementSelected, line);
      if (qty > remaining + REMAINING_EPSILON) {
        return setValidationError(
          translate(
            `Quantity for ${line.materialTitle} exceeds the returnable quantity.`,
            `كمية ${line.materialTitle} تتجاوز الكمية القابلة للارتجاع.`,
          ),
        );
      }
      if (qty > 0) {
        materialLineCount += 1;
        selectedReceivedDates.push(line.receivedAt);
      }
    }

    if (selectedUnitCount === 0 && materialLineCount === 0) {
      return setValidationError(
        translate(
          "Select at least one product unit or enter a material quantity.",
          "اختر وحدة منتج واحدة أدخل كمية مادة على الأقل.",
        ),
      );
    }

    const latestReceivedDate = selectedReceivedDates
      .map((value) => toDatePickerValue(value))
      .filter((value): value is string => !!value)
      .sort()
      .at(-1);
    if (latestReceivedDate && returnedAt < latestReceivedDate) {
      return setValidationError(
        translate(
          "Return date cannot be before the parent reception date.",
          "تاريخ الارتجاع لا يمكن أن يسبق تاريخ الاستلام الأصلي.",
        ),
      );
    }

    mutation.mutate();
  }

  const contractLabel = contractQuery.data
    ? `${contractQuery.data.legacyNumber?.trim() || contractQuery.data.code} - ${contractQuery.data.customer.name}`
    : null;

  function handleBack() {
    confirmNavigation(() => router.back());
  }

  return (
    <div className="flex min-h-full flex-col gap-5">
      <ReturnFormHeading title={pageTitle} onBack={handleBack} />

      {isBootstrapping ? (
        <LoadingSection
          message={
            isEdit
              ? translate("Loading return voucher...", "جاري تحميل سند الارتجاع...")
              : translate("Loading returnable items...", "جاري تحميل البنود القابلة للارتجاع...")
          }
        />
      ) : isEdit && returnQuery.error ? (
        <ErrorSection
          errorTitle={translate("Error loading return voucher", "خطأ في تحميل سند الارتجاع")}
          errorMessage={getErrorMessage(locale, returnQuery.error)}
          button={{
            text: translate("Try again", "حاول مرة أخرى"),
            onClick: () => returnQuery.refetch(),
          }}
        />
      ) : effectiveContractId && contractQuery.error ? (
        <ErrorSection
          errorTitle={translate("Error loading contract review", "خطأ في تحميل مراجعة العقد")}
          errorMessage={getErrorMessage(locale, contractQuery.error)}
          button={{
            text: translate("Try again", "حاول مرة أخرى"),
            onClick: () => contractQuery.refetch(),
          }}
        />
      ) : effectiveContractId && returnableQuery.error ? (
        <ErrorSection
          errorTitle={translate("Error loading returnable items", "خطأ في تحميل البنود القابلة للارتجاع")}
          errorMessage={getErrorMessage(locale, returnableQuery.error)}
          button={{
            text: translate("Try again", "حاول مرة أخرى"),
            onClick: () => returnableQuery.refetch(),
          }}
        />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <section className="overflow-hidden rounded-2xl bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-teal-800 text-white">
                <ClipboardList size={18} />
              </span>
              <div>
                <h4 className="text-base font-semibold text-gray-950">{translate("Voucher details", "بيانات السند")}</h4>
                <p className="text-sm text-gray-500">
                  {translate("Contract review and return date.", "مراجعة العقد وتاريخ الارتجاع.")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 px-5 py-5 md:grid-cols-2">
              <div className="md:col-span-2 md:max-w-xl">
                {contractLocked ? (
                  <TextInput
                    label={translate("Contract review", "مراجعة العقد")}
                    value={contractLabel ?? ""}
                    placeholder={translate("Contract review", "مراجعة العقد")}
                    readOnly
                    radius="md"
                  />
                ) : (
                  <SelectContract
                    label={translate("Contract review", "مراجعة العقد")}
                    placeholder={translate("Search by number or customer...", "ابحث بالرقم أو العميل...")}
                    value={contractId}
                    setValue={(value) => handleContractChange(typeof value === "function" ? value(contractId) : value)}
                    includeCancelled
                    required
                  />
                )}
              </div>

              <DatePickerInput
                label={translate("Date", "التاريخ")}
                value={returnedAt}
                onChange={setReturnedAt}
                placeholder={translate("Select a date", "اختر تاريخًا")}
                required
              />

              <Textarea
                className="md:col-span-2"
                label={translate("Notes", "الملاحظات")}
                value={notes}
                onChange={(event) => setNotes(event.currentTarget.value)}
                placeholder={translate("Optional note for this return voucher", "ملاحظة اختيارية لسند الارتجاع")}
                minRows={2}
                autosize
                radius="md"
              />
            </div>
          </section>

          {!effectiveContractId ? (
            <section className="overflow-hidden rounded-2xl bg-white px-5 py-8">
              <EmptySection
                message={translate(
                  "Select a contract review to load returnable items.",
                  "اختر مراجعة عقد لتحميل البنود القابلة للارتجاع.",
                )}
              />
            </section>
          ) : !hasAnyReturnable && linesSeededForContractId === effectiveContractId ? (
            <section className="overflow-hidden rounded-2xl bg-white px-5 py-8">
              <EmptySection
                message={translate(
                  "This contract review has nothing left to return.",
                  "مراجعة العقد هذه لا تحتوي على بنود متبقية للارتجاع.",
                )}
              />
            </section>
          ) : (
            <div className="flex flex-col gap-5">
              {showReceptionFilter ? (
                <section className="rounded-2xl bg-white px-5 py-4">
                  <DataSelect
                    label={translate("Reception voucher", "سند الاستلام")}
                    placeholder={translate("Filter by reception number", "تصفية برقم سند الاستلام")}
                    value={activeReceptionFilterId}
                    setValue={setReceptionFilterId}
                    data={receptionOptions}
                    searchable
                    clearable
                    className="max-w-sm"
                  />
                </section>
              ) : null}

              {!hasVisibleReturnable ? (
                <NoResultsSection
                  keyword={
                    receptionOptions.find((option) => option.value === activeReceptionFilterId)?.label ||
                    translate("selected reception voucher", "سند الاستلام المحدد")
                  }
                  button={{
                    text: translate("View all receptions", "عرض كل سندات الاستلام"),
                    onClick: () => setReceptionFilterId(null),
                  }}
                />
              ) : (
                <>
                  {visibleProductLines.length > 0 ? (
                    <ReturnProductSection
                      locale={locale}
                      lines={productLines}
                      receptionFilterId={activeReceptionFilterId}
                      onChange={setProductLines}
                    />
                  ) : null}
                  {visibleSuppliedLines.length > 0 ? (
                    <ReturnMaterialSection
                      locale={locale}
                      title={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)}
                      description={translate(
                        "Enter quantities to return against each reception line.",
                        "أدخل الكميات المرتجعة مقابل كل بند استلام.",
                      )}
                      lines={suppliedLines}
                      receptionFilterId={activeReceptionFilterId}
                      showUnitColumn={false}
                      onChange={(next) =>
                        setMaterialLines((prev) => [
                          ...prev.filter((line) => line.kind !== SALES_LINE_KINDS.SUPPLIED_PRODUCT),
                          ...next,
                        ])
                      }
                    />
                  ) : null}
                  {visibleWarehouseMaterialLines.length > 0 ? (
                    <ReturnMaterialSection
                      locale={locale}
                      title={getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale)}
                      description={translate(
                        "Enter returned quantities within the remaining returnable balance.",
                        "أدخل الكميات المرتجعة ضمن الرصيد المتبقي القابل للارتجاع.",
                      )}
                      lines={warehouseMaterialLines}
                      receptionFilterId={activeReceptionFilterId}
                      showUnitColumn
                      onChange={(next) =>
                        setMaterialLines((prev) => [
                          ...prev.filter((line) => line.kind !== SALES_LINE_KINDS.MATERIAL),
                          ...next,
                        ])
                      }
                    />
                  ) : null}
                </>
              )}
            </div>
          )}

          {errorMessage ? <ErrorAlert error={errorMessage} /> : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="light" color="dark" radius="md" onClick={handleBack}>
              {translation.cancel}
            </Button>
            <Button type="submit" color="haze" radius="md" loading={mutation.isPending}>
              {isEdit
                ? translate("Save return voucher", "حفظ سند الارتجاع")
                : translate("Create return voucher", "إنشاء سند الارتجاع")}
            </Button>
          </div>
        </form>
      )}

      {unsavedChangesModal}
    </div>
  );
}

function ReturnFormHeading({ onBack, title }: { onBack: () => void; title: { en: string; ar: string } }) {
  const { translate, translation } = useI18n();

  return (
    <header className="flex items-center gap-3">
      <Button
        type="button"
        onClick={onBack}
        title={translation.back}
        aria-label={translation.back}
        variant="light"
        color="dark"
        radius={20}
        p={0}
        h={40}
        w={40}
      >
        <ArrowLeft size={18} style={{ transform: `rotateY(${translate("0deg", "180deg")})` }} />
      </Button>
      <h1>{translate(title.en, title.ar)}</h1>
    </header>
  );
}

function ReturnProductSection({
  locale,
  lines,
  receptionFilterId,
  onChange,
}: {
  locale: Locale;
  lines: ProductLineDraft[];
  receptionFilterId: string | null;
  onChange: (lines: ProductLineDraft[]) => void;
}) {
  const { translate } = useI18n();
  const visibleLines = lines
    .map((line) => ({
      ...line,
      units: line.units.filter((unit) => matchesReceptionFilter(unit.receptionId, receptionFilterId)),
    }))
    .filter((line) => line.units.length > 0);
  const selectableCount = lines.reduce((sum, line) => sum + line.units.length, 0);
  const selectedCount = lines.reduce((sum, line) => sum + line.units.filter((unit) => unit.selected).length, 0);

  function updateUnit(customerReceptionItemId: string, patch: Partial<ProductUnitDraft>) {
    onChange(
      lines.map((line) => ({
        ...line,
        units: line.units.map((unit) =>
          unit.customerReceptionItemId === customerReceptionItemId ? { ...unit, ...patch } : unit,
        ),
      })),
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-teal-800 text-white">
            <Boxes size={18} />
          </span>
          <div>
            <h4 className="text-base font-semibold text-gray-950">
              {getSalesLineKindLabel(SALES_LINE_KINDS.PRODUCT, locale)}
            </h4>
            <p className="text-sm text-gray-500">
              {translate(
                "Select the received product units included in this return.",
                "اختر وحدات المنتجات المستلمة المدرجة في هذا الارتجاع.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <span>
            {translate(`${selectedCount} of ${selectableCount} selected`, `${selectedCount} من ${selectableCount} محددة`)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3 px-5 py-5">
        {visibleLines.map((line) => {
          const lineSelected = line.units.filter((unit) => unit.selected).length;
          const contractTitle = line.title?.trim() || "";
          const baseTitle = line.product.title;
          const showContractTitle = contractTitle.length > 0 && contractTitle !== baseTitle;

          return (
            <div key={line.contractItemId} className="overflow-hidden rounded-xl border border-gray-100 bg-white">
              <div className="flex flex-wrap items-start gap-2 border-b border-gray-100 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-gray-900">{baseTitle}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-gray-500">
                    <span className="font-mono">{line.product.code}</span>
                    <span className="text-gray-300">·</span>
                    <span>{formatDimensionLabel(line.productDimension)}</span>
                    <span className="text-gray-300">·</span>
                    <span>
                      {translate(`${lineSelected}/${line.units.length} units`, `${lineSelected}/${line.units.length} وحدة`)}
                    </span>
                  </div>
                  {showContractTitle ? (
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{contractTitle}</p>
                  ) : null}
                </div>
              </div>

              <div className="overflow-x-auto bg-white">
                <Table
                  withColumnBorders
                  className="w-full table-fixed"
                  horizontalSpacing="xs"
                  verticalSpacing="xs"
                >
                  <Table.Thead className="bg-gray-50">
                    <Table.Tr className="h-9">
                      <Table.Th className="w-12 text-center! text-gray-500" />
                      <Table.Th className="w-[28%] text-xs font-medium tracking-wide text-gray-500 uppercase">
                        {translate("Serial number", "الرقم المسلسل")}
                      </Table.Th>
                      <Table.Th className="w-[22%] text-xs font-medium tracking-wide text-gray-500 uppercase">
                        {translate("Reception voucher", "سند الاستلام")}
                      </Table.Th>
                      <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                        {translate("Notes", "الملاحظات")}
                      </Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {line.units.map((unit) => (
                      <Table.Tr key={unit.customerReceptionItemId} className="h-10 text-gray-700">
                        <Table.Td className="w-12 text-center align-middle">
                          <div className="flex h-5 items-center justify-center">
                            <Checkbox
                              checked={unit.selected}
                              onChange={(event) =>
                                updateUnit(unit.customerReceptionItemId, {
                                  selected: event.currentTarget.checked,
                                })
                              }
                              color="haze"
                            />
                          </div>
                        </Table.Td>
                        <Table.Td className="truncate font-mono tabular-nums align-middle">{unit.serialNumber}</Table.Td>
                        <Table.Td className="truncate font-mono align-middle">{unit.receptionLabel}</Table.Td>
                        <Table.Td className="align-middle">
                          <TextInput
                            value={unit.notes}
                            onChange={(event) => {
                              if (!unit.selected) return;
                              updateUnit(unit.customerReceptionItemId, {
                                notes: event.currentTarget.value,
                              });
                            }}
                            readOnly={!unit.selected}
                            tabIndex={unit.selected ? 0 : -1}
                            variant="unstyled"
                            radius={0}
                            styles={{
                              input: {
                                ...UNSTYLED_INPUT_STYLES.input,
                                cursor: unit.selected ? "text" : "default",
                                color: unit.selected ? undefined : "var(--mantine-color-gray-5)",
                              },
                            }}
                            placeholder={unit.selected ? translate("Optional", "اختياري") : unit.notes || "-"}
                          />
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ReturnMaterialSection({
  locale,
  title,
  description,
  lines,
  receptionFilterId,
  showUnitColumn,
  onChange,
}: {
  locale: Locale;
  title: string;
  description: string;
  lines: MaterialLineDraft[];
  receptionFilterId: string | null;
  showUnitColumn: boolean;
  onChange: (lines: MaterialLineDraft[]) => void;
}) {
  const { translate } = useI18n();
  const visibleLines = lines.filter((line) => matchesReceptionFilter(line.receptionId, receptionFilterId));

  function updateLine(customerReceptionMaterialItemId: string, patch: Partial<MaterialLineDraft>) {
    onChange(
      lines.map((line) =>
        line.customerReceptionMaterialItemId === customerReceptionMaterialItemId ? { ...line, ...patch } : line,
      ),
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-teal-800 text-white">
            <Package size={18} />
          </span>
          <div>
            <h4 className="text-base font-semibold text-gray-950">{title}</h4>
            <p className="text-sm text-gray-500">{description}</p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto px-5 py-5">
        <Table
          withColumnBorders
          className="w-full min-w-max text-nowrap [&_td]:align-top [&_th]:align-top"
          horizontalSpacing="xs"
          verticalSpacing="xs"
        >
          <Table.Thead className="bg-gray-50">
            <Table.Tr className="h-9">
              <Table.Th className="w-[44rem] min-w-[36rem] text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Item", "البند")}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Reception voucher", "سند الاستلام")}
              </Table.Th>
              {showUnitColumn ? (
                <Table.Th className="w-20 max-w-24 text-xs font-medium tracking-wide text-gray-500 uppercase">
                  {translate("Unit", "الوحدة")}
                </Table.Th>
              ) : null}
              <Table.Th className="w-20 max-w-24 text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Returnable", "قابل للارتجاع")}
              </Table.Th>
              <Table.Th className="w-28 max-w-32 text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Quantity", "الكمية")}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Notes", "الملاحظات")}
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {visibleLines.map((line) => {
              const remaining = remainingInUnit(
                line.remainingInLineUnit,
                line.lineUnit,
                line.unitOfMeasurementSelected,
                line,
              );
              const unitOptions = getMaterialUnitSelectOptions(line.baseUnit, line.unitConversions, locale);
              const showUnitSelect = unitOptions.length > 1;
              const contractTitle = line.title?.trim() || "";
              const showContractTitle = contractTitle.length > 0 && contractTitle !== line.materialTitle;

              return (
                <Table.Tr key={line.customerReceptionMaterialItemId} className="text-gray-700">
                  <Table.Td className="w-[44rem] min-w-[36rem] align-top whitespace-normal">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm leading-snug font-semibold text-gray-800">{line.materialTitle}</span>
                      <span className="font-mono text-xs font-normal text-gray-500">{line.materialCode}</span>
                      {showContractTitle ? (
                        <span className="text-sm leading-relaxed text-gray-600">{contractTitle}</span>
                      ) : null}
                    </div>
                  </Table.Td>
                  <Table.Td className="align-top font-mono text-sm">{line.receptionLabel}</Table.Td>
                  {showUnitColumn ? (
                    <Table.Td className="w-20 max-w-24 align-top">
                      {showUnitSelect ? (
                        <DataSelect
                          value={line.unitOfMeasurementSelected}
                          setValue={(value) => {
                            const nextUnit = (
                              typeof value === "function" ? value(line.unitOfMeasurementSelected) : value
                            ) as MaterialUnit | null;
                            if (!nextUnit || nextUnit === line.unitOfMeasurementSelected) return;

                            const prevRemaining = remaining;
                            const nextRemaining = remainingInUnit(
                              line.remainingInLineUnit,
                              line.lineUnit,
                              nextUnit,
                              line,
                            );
                            const scale = prevRemaining === 0 ? 1 : nextRemaining / prevRemaining;
                            const qty = draftQuantity(line.quantity);

                            updateLine(line.customerReceptionMaterialItemId, {
                              unitOfMeasurementSelected: nextUnit,
                              quantity: line.quantity === "" ? "" : qty * scale,
                            });
                          }}
                          data={unitOptions}
                          variant="unstyled"
                          radius={0}
                          searchable
                          allowDeselect={false}
                          styles={{ input: { minHeight: 0, height: "auto", padding: 0, cursor: "pointer" } }}
                        />
                      ) : (
                        <span className="text-sm text-gray-600">
                          {getMaterialUnitLabel(line.unitOfMeasurementSelected, locale)}
                        </span>
                      )}
                    </Table.Td>
                  ) : null}
                  <Table.Td className="w-20 max-w-24 align-top">
                    <span className="text-sm font-medium text-gray-700">{formatQuantity(remaining)}</span>
                  </Table.Td>
                  <Table.Td className="w-28 max-w-32 align-top transition-colors focus-within:bg-teal-50/60">
                    <NumberInput
                      value={line.quantity}
                      onChange={(value) =>
                        updateLine(line.customerReceptionMaterialItemId, {
                          quantity: typeof value === "number" ? value : "",
                        })
                      }
                      min={0}
                      max={remaining}
                      decimalScale={6}
                      hideControls
                      variant="unstyled"
                      radius={0}
                      styles={UNSTYLED_INPUT_STYLES}
                      placeholder={translate("Enter quantity", "أدخل الكمية")}
                    />
                  </Table.Td>
                  <Table.Td className="align-top">
                    <TextInput
                      value={line.notes}
                      onChange={(event) =>
                        updateLine(line.customerReceptionMaterialItemId, { notes: event.currentTarget.value })
                      }
                      variant="unstyled"
                      radius={0}
                      styles={UNSTYLED_INPUT_STYLES}
                      placeholder={translate("Optional", "اختياري")}
                    />
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </div>
    </section>
  );
}
