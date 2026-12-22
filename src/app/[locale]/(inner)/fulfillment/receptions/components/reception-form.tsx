"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Checkbox, NumberInput, Table, Textarea, TextInput, Tooltip } from "@mantine/core";
import { ArrowLeft, Boxes, CheckCircle2, ClipboardList, Package, Sparkles } from "lucide-react";
import SelectContract from "@/components/global/selections/remote-based/select-contract";
import DatePickerInput from "@/components/ui/date-picker-input";
import DataSelect from "@/components/ui/data-select";
import ErrorAlert from "@/components/ui/error-alert";
import EmptySection from "@/components/ui/sections/empty";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useUnsavedChangesWarning from "@/hooks/use-unsaved-changes-warning";
import contractsApi from "@/lib/api/contracts";
import customerReceptionsApi from "@/lib/api/customer-receptions";
import { queryKeys } from "@/lib/api/query-keys";
import { getSalesLineKind, getSalesLineKindLabel, SALES_LINE_KINDS } from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES } from "@/lib/constants/enums/line-item-types";
import { getMaterialUnitLabel, getMaterialUnitSelectOptions, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { staleTimes } from "@/lib/constants/stale-times";
import { dateOnlyToTwoPmIso, toDatePickerValue } from "@/lib/helpers/datetime-picker";
import { formatDimensionLabel } from "@/lib/helpers/format-dimension-label";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { resolveDisplayUnit, toBaseQuantity, toDisplayQuantity } from "@/lib/helpers/unit-conversion";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import type { ContractMaterialItem, ContractProductItem, ContractProductUnit } from "@/types/contract";
import type {
  CreateCustomerReceptionDto,
  CustomerReceptionDetailed,
  UpdateCustomerReceptionDto,
} from "@/types/customer-reception";
import type { MaterialUnitConversionSummary } from "@/types/material";

const REMAINING_EPSILON = 1e-9;
const UNSTYLED_INPUT_STYLES = { input: { minHeight: 0, height: "auto", padding: 0 } } as const;

type ProductUnitDraft = {
  productUnitId: string;
  serialNumber: string;
  selected: boolean;
  notes: string;
  takenByOther: boolean;
  lockedByReturn: boolean;
};

type ProductLineDraft = {
  contractItemId: string;
  title: string | null;
  product: ContractProductItem["product"];
  productDimension: ContractProductItem["productDimension"];
  units: ProductUnitDraft[];
  fullyReceived: boolean;
};

type MaterialLineDraft = {
  contractItemId: string;
  title: string | null;
  materialCode: string;
  materialTitle: string;
  materialType: ContractMaterialItem["material"]["materialType"];
  kind: typeof SALES_LINE_KINDS.MATERIAL | typeof SALES_LINE_KINDS.SUPPLIED_PRODUCT;
  baseUnit: MaterialUnit;
  unitConversions: MaterialUnitConversionSummary[];
  lineUnit: MaterialUnit;
  remainingInLineUnit: number;
  minQuantityInLineUnit: number;
  unitOfMeasurementSelected: MaterialUnit;
  quantity: number | "";
  notes: string;
  fullyReceived: boolean;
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

function quantityInLineUnit(
  quantity: number,
  selectedUnit: MaterialUnit,
  lineUnit: MaterialUnit,
  item: Pick<MaterialLineDraft, "baseUnit" | "unitConversions">,
) {
  const selectedFactor = resolveDisplayUnit(selectedUnit, item.baseUnit, item.unitConversions).factor;
  const lineFactor = resolveDisplayUnit(lineUnit, item.baseUnit, item.unitConversions).factor;
  const base = toBaseQuantity(quantity, selectedFactor);
  return toDisplayQuantity(base, lineFactor);
}

function buildProductLines(
  items: ContractProductItem[],
  receptionUnitIds: Set<string>,
  receptionNotesByUnitId: Map<string, string | null>,
  returnedUnitIds: Set<string>,
): ProductLineDraft[] {
  return items
    .filter((item) => !item.cancelledAt)
    .map((item) => {
      const units = (item.productUnits ?? [])
        .filter((unit) => !unit.cancelledAt)
        .map((unit: ContractProductUnit) => {
          const onThisReception = receptionUnitIds.has(unit.id);
          const takenByOther = !!unit.customerReceivedAt && !onThisReception;
          const lockedByReturn = returnedUnitIds.has(unit.id);
          return {
            productUnitId: unit.id,
            serialNumber: unit.serialNumber,
            selected: onThisReception,
            notes: receptionNotesByUnitId.get(unit.id) ?? "",
            takenByOther,
            lockedByReturn,
          };
        });

      const hasSelectable = units.some((unit) => !unit.takenByOther);
      return {
        contractItemId: item.id,
        title: item.title,
        product: item.product,
        productDimension: item.productDimension,
        units,
        fullyReceived: units.length > 0 && !hasSelectable,
      };
    })
    .filter((line) => line.units.length > 0);
}

function buildMaterialLines(
  items: ContractMaterialItem[],
  receptionByContractItemId: Map<
    string,
    { quantity: number; unitOfMeasurementSelected: MaterialUnit; notes: string | null; quantityReturned: number }
  >,
): MaterialLineDraft[] {
  return items
    .filter((item) => !item.cancelledAt)
    .map((item) => {
      const kind = getSalesLineKind(LINE_ITEM_TYPES.MATERIAL, item.material.materialType);
      if (kind === SALES_LINE_KINDS.PRODUCT) return null;

      const conversions = item.material.unitConversions ?? [];
      const existing = receptionByContractItemId.get(item.id);
      const existingInLineUnit = existing
        ? quantityInLineUnit(existing.quantity, existing.unitOfMeasurementSelected, item.unitOfMeasurementSelected, {
            baseUnit: item.material.unitOfMeasurement,
            unitConversions: conversions,
          })
        : 0;
      const remainingInLineUnit = Math.max(0, Number(item.quantityRemaining ?? item.quantity) + existingInLineUnit);
      const minQuantityInLineUnit = existing
        ? quantityInLineUnit(existing.quantityReturned, existing.unitOfMeasurementSelected, item.unitOfMeasurementSelected, {
            baseUnit: item.material.unitOfMeasurement,
            unitConversions: conversions,
          })
        : 0;
      const fullyReceived = remainingInLineUnit <= REMAINING_EPSILON && !existing;

      return {
        contractItemId: item.id,
        title: item.title,
        materialCode: item.material.code,
        materialTitle: item.material.title,
        materialType: item.material.materialType,
        kind,
        baseUnit: item.material.unitOfMeasurement,
        unitConversions: conversions,
        lineUnit: item.unitOfMeasurementSelected,
        remainingInLineUnit,
        minQuantityInLineUnit,
        unitOfMeasurementSelected: existing?.unitOfMeasurementSelected ?? item.unitOfMeasurementSelected,
        quantity: existing ? existing.quantity : ("" as const),
        notes: existing?.notes ?? "",
        fullyReceived,
      } satisfies MaterialLineDraft;
    })
    .filter((line): line is MaterialLineDraft => line != null);
}

export default function ReceptionForm({
  mode,
  receptionId,
  initialContractId,
}: {
  mode: "create" | "edit";
  receptionId?: string;
  initialContractId?: string | null;
}) {
  const { locale, translate, translation } = useI18n();
  const router = useRouter();
  const getLocalizedHref = useLocaleHref();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();

  const isEdit = mode === "edit";
  const pageTitle = isEdit
    ? { en: "Edit reception voucher", ar: "تعديل سند الاستلام" }
    : { en: "Create reception voucher", ar: "إنشاء سند استلام" };
  const pageTitleLabel = translate(pageTitle.en, pageTitle.ar);

  useDocumentTitle(pageTitleLabel, "dashboard");

  const [contractId, setContractId] = useState<string | null>(initialContractId ?? null);
  const [legacyNumber, setLegacyNumber] = useState("");
  const [receivedAt, setReceivedAt] = useState<string | null>(toDatePickerValue(new Date()));
  const [notes, setNotes] = useState("");
  const [productLines, setProductLines] = useState<ProductLineDraft[]>([]);
  const [materialLines, setMaterialLines] = useState<MaterialLineDraft[]>([]);
  const [linesSeededForContractId, setLinesSeededForContractId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);

  const contractLocked = isEdit || !!initialContractId;

  const receptionQuery = useQuery({
    queryKey: queryKeys.customerReceptions.detail(receptionId ?? ""),
    queryFn: ({ signal }) => customerReceptionsApi.get({ privateRequest, id: receptionId!, signal }),
    staleTime: staleTimes.customerReceptions,
    enabled: isEdit && !!receptionId,
  });

  const effectiveContractId = isEdit ? (receptionQuery.data?.contractId ?? null) : contractId;

  const contractQuery = useQuery({
    queryKey: queryKeys.contracts.detail(effectiveContractId ?? ""),
    queryFn: ({ signal }) => contractsApi.get({ privateRequest, id: effectiveContractId!, signal }),
    staleTime: staleTimes.contracts,
    enabled: !!effectiveContractId,
  });

  useEffect(() => {
    if (!isEdit || !receptionQuery.data || linesSeededForContractId) return;
    const reception = receptionQuery.data;
    setContractId(reception.contractId);
    setLegacyNumber(reception.legacyNumber ?? "");
    setReceivedAt(toDatePickerValue(reception.receivedAt));
    setNotes(reception.notes ?? "");
  }, [isEdit, receptionQuery.data, linesSeededForContractId]);

  useEffect(() => {
    const contract = contractQuery.data;
    if (!contract || !effectiveContractId) return;
    if (linesSeededForContractId === effectiveContractId) return;
    if (isEdit && (!receptionQuery.data || receptionQuery.data.contractId !== effectiveContractId)) return;

    const reception = isEdit ? receptionQuery.data : null;
    const receptionUnitIds = new Set(reception?.items.map((item) => item.productUnitId) ?? []);
    const receptionNotesByUnitId = new Map(
      (reception?.items ?? []).map((item) => [item.productUnitId, item.notes] as const),
    );
    const returnedUnitIds = new Set(
      (reception?.items ?? []).filter((item) => item.returned).map((item) => item.productUnitId),
    );
    const receptionByContractItemId = new Map(
      (reception?.materialItems ?? []).map((item) => [
        item.contractItemId,
        {
          quantity: item.quantity,
          unitOfMeasurementSelected: item.unitOfMeasurementSelected,
          notes: item.notes,
          quantityReturned: item.quantityReturned ?? 0,
        },
      ]),
    );

    const productItems = contract.items.filter(
      (item): item is ContractProductItem => item.itemType === LINE_ITEM_TYPES.PRODUCT,
    );
    const materialItems = contract.items.filter(
      (item): item is ContractMaterialItem => item.itemType === LINE_ITEM_TYPES.MATERIAL,
    );

    const nextProductLines = buildProductLines(productItems, receptionUnitIds, receptionNotesByUnitId, returnedUnitIds);
    const nextMaterialLines = buildMaterialLines(materialItems, receptionByContractItemId);

    setProductLines(nextProductLines);
    setMaterialLines(nextMaterialLines);
    setLinesSeededForContractId(effectiveContractId);
    setInitialSnapshot(
      JSON.stringify({
        contractId: effectiveContractId,
        legacyNumber: isEdit ? (reception?.legacyNumber ?? null) : null,
        receivedAt: isEdit ? toDatePickerValue(reception!.receivedAt) : toDatePickerValue(new Date()),
        notes: isEdit ? (reception?.notes ?? "") : "",
        productLines: nextProductLines,
        materialLines: nextMaterialLines,
      }),
    );
  }, [contractQuery.data, effectiveContractId, isEdit, linesSeededForContractId, receptionQuery.data]);

  useEffect(() => {
    if (isEdit || !contractId) return;
    if (linesSeededForContractId && linesSeededForContractId !== contractId) {
      setProductLines([]);
      setMaterialLines([]);
      setLinesSeededForContractId(null);
      setInitialSnapshot(null);
    }
  }, [contractId, isEdit, linesSeededForContractId]);

  const mutation = useMutation({
    mutationFn: async () => {
      const items = productLines.flatMap((line) =>
        line.units
          .filter((unit) => (unit.selected || unit.lockedByReturn) && !unit.takenByOther)
          .map((unit) => ({
            productUnitId: unit.productUnitId,
            notes: unit.notes.trim() || null,
          })),
      );

      const materialItems = materialLines
        .filter((line) => !line.fullyReceived && draftQuantity(line.quantity) > 0)
        .map((line) => ({
          contractItemId: line.contractItemId,
          quantity: draftQuantity(line.quantity),
          unitOfMeasurementSelected: line.unitOfMeasurementSelected,
          notes: line.notes.trim() || null,
        }));

      if (isEdit) {
        const dto: UpdateCustomerReceptionDto = {
          receivedAt: dateOnlyToTwoPmIso(receivedAt)!,
          notes: notes.trim() || null,
          items,
          materialItems,
        };
        return await customerReceptionsApi.update({ privateRequest, id: receptionId!, dto });
      }

      const dto: CreateCustomerReceptionDto = {
        contractId: contractId!,
        legacyNumber: legacyNumber.trim(),
        receivedAt: dateOnlyToTwoPmIso(receivedAt)!,
        notes: notes.trim() || null,
        items,
        materialItems,
      };
      return await customerReceptionsApi.create({ privateRequest, dto });
    },
    onSuccess: async (saved: CustomerReceptionDetailed) => {
      setSubmitted(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.customerReceptions.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.customerReturns.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.contracts.detail(saved.contractId) }),
      ]);
      router.push(getLocalizedHref(`/fulfillment/receptions/${saved.id}`));
    },
  });

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        contractId: effectiveContractId,
        legacyNumber: isEdit ? null : legacyNumber,
        receivedAt,
        notes,
        productLines,
        materialLines,
      }),
    [effectiveContractId, isEdit, legacyNumber, materialLines, notes, productLines, receivedAt],
  );

  const isDirty = !!initialSnapshot && currentSnapshot !== initialSnapshot;
  const [confirmNavigation, unsavedChangesModal] = useUnsavedChangesWarning(isDirty && !submitted);

  const suppliedLines = materialLines.filter((line) => line.kind === SALES_LINE_KINDS.SUPPLIED_PRODUCT);
  const warehouseMaterialLines = materialLines.filter((line) => line.kind === SALES_LINE_KINDS.MATERIAL);

  const hasAnyReceivable =
    productLines.some((line) => line.units.some((unit) => !unit.takenByOther)) ||
    materialLines.some((line) => !line.fullyReceived);

  const errorMessage = validationError || (mutation.error ? getErrorMessage(locale, mutation.error) : "");

  const isBootstrapping =
    (isEdit && receptionQuery.isFetching && !receptionQuery.data) ||
    (!!effectiveContractId && contractQuery.isFetching && !contractQuery.data);

  async function fillNextLegacyNumber() {
    setValidationError("");
    try {
      const result = await customerReceptionsApi.getNextLegacyNumber({ privateRequest });
      setLegacyNumber(String(result.nextLegacyNumber));
    } catch (error) {
      setValidationError(getErrorMessage(locale, error));
    }
  }

  function handleContractChange(next: string | null) {
    setContractId(next);
    setValidationError("");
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

    if (contractQuery.data?.cancelledAt) {
      return setValidationError(
        translate(
          "Cannot create or update a reception for a cancelled contract review.",
          "لا يمكن إنشاء أو تحديث سند استلام لمراجعة عقد ملغاة.",
        ),
      );
    }

    if (!isEdit) {
      if (!legacyNumber.trim()) {
        return setValidationError(translate("Enter a valid paper reception number.", "أدخل رقم سند استلام ورقي صالحًا."));
      }
    }

    if (!receivedAt || !dateOnlyToTwoPmIso(receivedAt)) {
      return setValidationError(translate("Select a reception date.", "اختر تاريخ الاستلام."));
    }

    if (!hasAnyReceivable) {
      return setValidationError(
        translate(
          "This contract review has nothing left to receive.",
          "مراجعة العقد هذه لا تحتوي على بنود متبقية للاستلام.",
        ),
      );
    }

    let selectedUnitCount = 0;
    for (const line of productLines) {
      for (const unit of line.units) {
        if ((unit.selected || unit.lockedByReturn) && !unit.takenByOther) selectedUnitCount += 1;
      }
    }

    let materialLineCount = 0;
    for (const line of materialLines) {
      if (line.fullyReceived) continue;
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
      const minQuantity = remainingInUnit(line.minQuantityInLineUnit, line.lineUnit, line.unitOfMeasurementSelected, line);
      if (qty + REMAINING_EPSILON < minQuantity) {
        return setValidationError(
          translate(
            `Quantity for ${line.materialTitle} cannot be below the quantity already returned.`,
            `كمية ${line.materialTitle} لا يمكن أن تقل عن الكمية المرتجعة.`,
          ),
        );
      }
      if (qty > remaining + REMAINING_EPSILON) {
        return setValidationError(
          translate(
            `Quantity for ${line.materialTitle} exceeds the remaining quantity.`,
            `كمية ${line.materialTitle} تتجاوز الكمية المتبقية.`,
          ),
        );
      }
      if (qty > 0) materialLineCount += 1;
    }

    if (selectedUnitCount === 0 && materialLineCount === 0) {
      return setValidationError(
        translate(
          "Select at least one product unit or enter a material quantity.",
          "اختر وحدة منتج واحدة أدخل كمية مادة على الأقل.",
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
      <ReceptionFormHeading title={pageTitle} onBack={handleBack} />

      {isBootstrapping ? (
        <LoadingSection
          message={
            isEdit
              ? translate("Loading reception voucher...", "جاري تحميل سند الاستلام...")
              : translate("Loading contract review...", "جاري تحميل مراجعة العقد...")
          }
        />
      ) : isEdit && receptionQuery.error ? (
        <ErrorSection
          errorTitle={translate("Error loading reception voucher", "خطأ في تحميل سند الاستلام")}
          errorMessage={getErrorMessage(locale, receptionQuery.error)}
          button={{
            text: translate("Try again", "حاول مرة أخرى"),
            onClick: () => receptionQuery.refetch(),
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
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {errorMessage ? <ErrorAlert error={errorMessage} /> : null}

          <section className="overflow-hidden rounded-2xl bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-teal-800 text-white">
                <ClipboardList size={18} />
              </span>
              <div>
                <h4 className="text-base font-semibold text-gray-950">{translate("Voucher details", "بيانات السند")}</h4>
                <p className="text-sm text-gray-500">
                  {translate(
                    "Contract review, paper number, and reception date.",
                    "مراجعة العقد ورقم السند الورقي وتاريخ الاستلام.",
                  )}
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
                    required
                  />
                )}
              </div>

              <div className="flex items-end gap-2">
                <TextInput
                  className="flex-1"
                  label={translate("Reception voucher number", "رقم سند الاستلام")}
                  value={legacyNumber}
                  onChange={(event) => setLegacyNumber(event.currentTarget.value)}
                  placeholder={translate("Enter reception voucher number", "أدخل رقم سند الاستلام")}
                  required={!isEdit}
                  readOnly={isEdit}
                  radius="md"
                />
                {!isEdit ? (
                  <Button
                    type="button"
                    variant="light"
                    color="haze"
                    radius="md"
                    leftSection={<Sparkles size={14} />}
                    onClick={() => void fillNextLegacyNumber()}
                  >
                    {translate("Next number", "الرقم التالي")}
                  </Button>
                ) : null}
              </div>

              <DatePickerInput
                label={translate("Date", "التاريخ")}
                value={receivedAt}
                onChange={setReceivedAt}
                placeholder={translate("Select a date", "اختر تاريخًا")}
                required
              />

              <Textarea
                className="md:col-span-2"
                label={translate("Notes", "الملاحظات")}
                value={notes}
                onChange={(event) => setNotes(event.currentTarget.value)}
                placeholder={translate("Optional note for this reception voucher", "ملاحظة اختيارية لسند الاستلام")}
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
                  "Select a contract review to load receivable items.",
                  "اختر مراجعة عقد لتحميل البنود القابلة للاستلام.",
                )}
              />
            </section>
          ) : !hasAnyReceivable && linesSeededForContractId === effectiveContractId ? (
            <section className="overflow-hidden rounded-2xl bg-white px-5 py-8">
              <EmptySection
                message={translate(
                  "This contract review has nothing left to receive.",
                  "مراجعة العقد هذه لا تحتوي على بنود متبقية للاستلام.",
                )}
              />
            </section>
          ) : (
            <div className="flex flex-col gap-5">
              {productLines.length > 0 ? (
                <ReceptionProductSection locale={locale} lines={productLines} onChange={setProductLines} />
              ) : null}
              {suppliedLines.length > 0 ? (
                <ReceptionMaterialSection
                  locale={locale}
                  title={getSalesLineKindLabel(SALES_LINE_KINDS.SUPPLIED_PRODUCT, locale)}
                  description={translate(
                    "Select quantities still receivable on this contract review.",
                    "اختر الكميات المتبقية القابلة للاستلام في مراجعة العقد.",
                  )}
                  lines={suppliedLines}
                  showUnitColumn={false}
                  onChange={(next) =>
                    setMaterialLines((prev) => [
                      ...prev.filter((line) => line.kind !== SALES_LINE_KINDS.SUPPLIED_PRODUCT),
                      ...next,
                    ])
                  }
                />
              ) : null}
              {warehouseMaterialLines.length > 0 ? (
                <ReceptionMaterialSection
                  locale={locale}
                  title={getSalesLineKindLabel(SALES_LINE_KINDS.MATERIAL, locale)}
                  description={translate(
                    "Enter received quantities within the remaining balance.",
                    "أدخل الكميات المستلمة ضمن الرصيد المتبقي.",
                  )}
                  lines={warehouseMaterialLines}
                  showUnitColumn
                  onChange={(next) =>
                    setMaterialLines((prev) => [...prev.filter((line) => line.kind !== SALES_LINE_KINDS.MATERIAL), ...next])
                  }
                />
              ) : null}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="light" color="dark" radius="md" onClick={handleBack}>
              {translation.cancel}
            </Button>
            <Button type="submit" color="haze" radius="md" loading={mutation.isPending}>
              {isEdit
                ? translate("Save reception voucher", "حفظ سند الاستلام")
                : translate("Create reception voucher", "إنشاء سند الاستلام")}
            </Button>
          </div>
        </form>
      )}

      {unsavedChangesModal}
    </div>
  );
}

function ReceptionFormHeading({ onBack, title }: { onBack: () => void; title: { en: string; ar: string } }) {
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

function ReceptionProductSection({
  locale,
  lines,
  onChange,
}: {
  locale: Locale;
  lines: ProductLineDraft[];
  onChange: (lines: ProductLineDraft[]) => void;
}) {
  const { translate } = useI18n();
  const selectableCount = lines.reduce((sum, line) => sum + line.units.filter((unit) => !unit.takenByOther).length, 0);
  const selectedCount = lines.reduce(
    (sum, line) => sum + line.units.filter((unit) => unit.selected && !unit.takenByOther).length,
    0,
  );

  function updateUnit(contractItemId: string, productUnitId: string, patch: Partial<ProductUnitDraft>) {
    onChange(
      lines.map((line) =>
        line.contractItemId !== contractItemId
          ? line
          : {
              ...line,
              units: line.units.map((unit) => (unit.productUnitId === productUnitId ? { ...unit, ...patch } : unit)),
            },
      ),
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
                "Select the product units included in this reception.",
                "اختر وحدات المنتجات المدرجة في هذا الاستلام.",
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
        {lines.map((line) => {
          const lineSelected = line.units.filter((unit) => unit.selected && !unit.takenByOther).length;
          const lineSelectable = line.units.filter((unit) => !unit.takenByOther).length;
          const contractTitle = line.title?.trim() || "";
          const baseTitle = line.product.title;
          const showContractTitle = contractTitle.length > 0 && contractTitle !== baseTitle;

          return (
            <div
              key={line.contractItemId}
              className={[
                "overflow-hidden rounded-xl border border-gray-100",
                line.fullyReceived ? "bg-gray-50/50 opacity-60" : "bg-gray-50/40",
              ].join(" ")}
            >
              <div
                className={[
                  "flex flex-wrap items-start gap-2 border-b border-gray-100 px-4 py-3",
                  line.fullyReceived ? "bg-gray-50/80" : "bg-white",
                ].join(" ")}
              >
                <div className="min-w-0 flex-1">
                  <div className={["font-semibold", line.fullyReceived ? "text-gray-500" : "text-gray-900"].join(" ")}>
                    {baseTitle}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-gray-500">
                    <span className="font-mono">{line.product.code}</span>
                    <span className="text-gray-300">·</span>
                    <span>{formatDimensionLabel(line.productDimension)}</span>
                    {!line.fullyReceived ? (
                      <>
                        <span className="text-gray-300">·</span>
                        <span>
                          {translate(`${lineSelected}/${lineSelectable} units`, `${lineSelected}/${lineSelectable} وحدة`)}
                        </span>
                      </>
                    ) : null}
                  </div>
                  {showContractTitle ? (
                    <p
                      className={[
                        "mt-1.5 text-sm leading-relaxed",
                        line.fullyReceived ? "text-gray-400" : "text-gray-600",
                      ].join(" ")}
                    >
                      {contractTitle}
                    </p>
                  ) : null}
                </div>
                {line.fullyReceived ? (
                  <Badge
                    size="xs"
                    variant="light"
                    color="teal"
                    leftSection={<CheckCircle2 size={11} />}
                    className="normal-case"
                  >
                    {translate("Fully received", "مستلم بالكامل")}
                  </Badge>
                ) : null}
              </div>

              <div className={["overflow-x-auto", line.fullyReceived ? "bg-gray-50/40" : "bg-white"].join(" ")}>
                <Table
                  withColumnBorders
                  className="w-full min-w-max text-nowrap"
                  horizontalSpacing="xs"
                  verticalSpacing="xs"
                >
                  <Table.Thead className="bg-gray-50">
                    <Table.Tr className="h-9">
                      <Table.Th className="w-12 text-center! text-gray-500" />
                      <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                        {translate("Serial number", "الرقم المسلسل")}
                      </Table.Th>
                      <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                        {translate("Notes", "الملاحظات")}
                      </Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {line.units.map((unit) => {
                      const disabled = line.fullyReceived || unit.takenByOther || unit.lockedByReturn;
                      return (
                        <Table.Tr
                          key={unit.productUnitId}
                          className={disabled && !unit.selected ? "bg-gray-50/60 text-gray-400" : "text-gray-700"}
                        >
                          <Table.Td className="text-center">
                            <Checkbox
                              checked={unit.selected || unit.takenByOther || unit.lockedByReturn}
                              disabled={disabled}
                              onChange={(event) =>
                                updateUnit(line.contractItemId, unit.productUnitId, {
                                  selected: event.currentTarget.checked,
                                })
                              }
                              color="haze"
                            />
                          </Table.Td>
                          <Table.Td className="font-mono tabular-nums">
                            <span className="inline-flex items-center gap-2">
                              {unit.serialNumber}
                              {unit.lockedByReturn ? (
                                <Badge size="xs" variant="light" color="ochre" className="normal-case">
                                  {translate("Returned", "مرتجع")}
                                </Badge>
                              ) : null}
                            </span>
                          </Table.Td>
                          <Table.Td>
                            {unit.takenByOther || (disabled && !unit.lockedByReturn) ? (
                              <span className="text-sm text-gray-400">{unit.notes || "-"}</span>
                            ) : (
                              <TextInput
                                value={unit.notes}
                                onChange={(event) =>
                                  updateUnit(line.contractItemId, unit.productUnitId, {
                                    notes: event.currentTarget.value,
                                  })
                                }
                                variant="unstyled"
                                radius={0}
                                styles={UNSTYLED_INPUT_STYLES}
                                placeholder={translate("Optional", "اختياري")}
                              />
                            )}
                          </Table.Td>
                        </Table.Tr>
                      );
                    })}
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

function ReceptionMaterialSection({
  locale,
  title,
  description,
  lines,
  showUnitColumn,
  onChange,
}: {
  locale: Locale;
  title: string;
  description: string;
  lines: MaterialLineDraft[];
  showUnitColumn: boolean;
  onChange: (lines: MaterialLineDraft[]) => void;
}) {
  const { translate } = useI18n();
  const openCount = lines.filter((line) => !line.fullyReceived).length;
  const completedCount = lines.length - openCount;

  function updateLine(contractItemId: string, patch: Partial<MaterialLineDraft>) {
    onChange(lines.map((line) => (line.contractItemId === contractItemId ? { ...line, ...patch } : line)));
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
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <span>{translate(`${openCount} open`, `${openCount} مفتوح`)}</span>
          {completedCount > 0 ? (
            <>
              <span className="text-gray-300">·</span>
              <span className="text-teal-700">
                {translate(`${completedCount} fully received`, `${completedCount} مستلم بالكامل`)}
              </span>
            </>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto px-5 py-5">
        <Table withColumnBorders className="w-full min-w-max text-nowrap" horizontalSpacing="xs" verticalSpacing="xs">
          <Table.Thead className="bg-gray-50">
            <Table.Tr className="h-9">
              <Table.Th className="w-[52rem] min-w-[44rem] text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Item", "البند")}
              </Table.Th>
              {showUnitColumn ? (
                <Table.Th className="w-20 max-w-24 text-xs font-medium tracking-wide text-gray-500 uppercase">
                  {translate("Unit", "الوحدة")}
                </Table.Th>
              ) : null}
              <Table.Th className="w-20 max-w-24 text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Remaining", "المتبقي")}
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
            {lines.map((line) => {
              const remaining = remainingInUnit(
                line.remainingInLineUnit,
                line.lineUnit,
                line.unitOfMeasurementSelected,
                line,
              );
              const minQuantity = remainingInUnit(
                line.minQuantityInLineUnit,
                line.lineUnit,
                line.unitOfMeasurementSelected,
                line,
              );
              const unitOptions = getMaterialUnitSelectOptions(line.baseUnit, line.unitConversions, locale);
              const showUnitSelect = !line.fullyReceived && unitOptions.length > 1;
              const contractTitle = line.title?.trim() || "";
              const showContractTitle = contractTitle.length > 0 && contractTitle !== line.materialTitle;

              return (
                <Table.Tr
                  key={line.contractItemId}
                  className={line.fullyReceived ? "bg-gray-50/60 text-gray-400" : "text-gray-700"}
                >
                  <Table.Td className="w-[52rem] min-w-[44rem] whitespace-normal">
                    <div className="flex flex-col gap-0.5">
                      <span
                        className={[
                          "text-sm leading-snug font-semibold",
                          line.fullyReceived ? "text-gray-400" : "text-gray-800",
                        ].join(" ")}
                      >
                        {line.materialTitle}
                      </span>
                      <span className="font-mono text-xs font-normal text-gray-500">{line.materialCode}</span>
                      {showContractTitle ? (
                        <span
                          className={[
                            "text-sm leading-relaxed",
                            line.fullyReceived ? "text-gray-400" : "text-gray-600",
                          ].join(" ")}
                        >
                          {contractTitle}
                        </span>
                      ) : null}
                    </div>
                  </Table.Td>
                  {showUnitColumn ? (
                    <Table.Td className="w-20 max-w-24">
                      {showUnitSelect ? (
                        <DataSelect
                          value={line.unitOfMeasurementSelected}
                          setValue={(value) => {
                            const nextUnit = (
                              typeof value === "function" ? value(line.unitOfMeasurementSelected) : value
                            ) as MaterialUnit | null;
                            if (!nextUnit || nextUnit === line.unitOfMeasurementSelected) return;

                            const prevRemaining = remaining;
                            const nextRemaining = remainingInUnit(line.remainingInLineUnit, line.lineUnit, nextUnit, line);
                            const scale = prevRemaining === 0 ? 1 : nextRemaining / prevRemaining;
                            const qty = draftQuantity(line.quantity);

                            updateLine(line.contractItemId, {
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
                  <Table.Td className="w-20 max-w-24">
                    {line.fullyReceived ? (
                      <Tooltip withArrow label={translate("Fully received", "مستلم بالكامل")}>
                        <Badge size="lg" variant="light" color="teal" circle p={0} className="opacity-100">
                          <CheckCircle2 size={14} />
                        </Badge>
                      </Tooltip>
                    ) : (
                      <span className="text-sm font-medium text-gray-700">{formatQuantity(remaining)}</span>
                    )}
                  </Table.Td>
                  <Table.Td
                    className={[
                      "w-28 max-w-32",
                      line.fullyReceived ? undefined : "transition-colors focus-within:bg-teal-50/60",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {line.fullyReceived ? null : (
                      <NumberInput
                        value={line.quantity}
                        onChange={(value) =>
                          updateLine(line.contractItemId, {
                            quantity: typeof value === "number" ? value : "",
                          })
                        }
                        min={minQuantity}
                        max={remaining}
                        decimalScale={6}
                        hideControls
                        variant="unstyled"
                        radius={0}
                        styles={UNSTYLED_INPUT_STYLES}
                        placeholder={translate("Enter quantity", "أدخل الكمية")}
                      />
                    )}
                  </Table.Td>
                  <Table.Td>
                    {line.fullyReceived ? (
                      <span className="text-sm text-gray-400">{line.notes || "-"}</span>
                    ) : (
                      <TextInput
                        value={line.notes}
                        onChange={(event) => updateLine(line.contractItemId, { notes: event.currentTarget.value })}
                        variant="unstyled"
                        radius={0}
                        styles={UNSTYLED_INPUT_STYLES}
                        placeholder={translate("Optional", "اختياري")}
                      />
                    )}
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
