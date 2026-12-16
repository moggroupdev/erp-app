"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDisclosure } from "@mantine/hooks";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import type { Locale } from "@/lib/i18n/types";
import useUnsavedChangesWarning from "@/hooks/use-unsaved-changes-warning";
import usePrivateRequest from "@/hooks/use-private-request";
import materialsApi from "@/lib/api/materials";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatMoney } from "@/lib/helpers/format-money";
import {
  getInitialMaterialUnit,
  resolveDisplayUnit,
  shouldShowMaterialUnitSelect,
  toDisplayUnitPrice,
} from "@/lib/helpers/unit-conversion";
import { isManufacturedMaterial, type MaterialType } from "@/lib/constants/enums/material-types";
import { usesMmRecipe, type MmSourcingType } from "@/lib/constants/enums/mm-sourcing-types";
import { getMaterialUnitLabel, getMaterialUnitSelectOptions, type MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import type { BomItemWithMaterial } from "@/types/bom";
import type { MaterialUnitConversionSummary, MaterialWithUnitConversionsSelection } from "@/types/material";
import { Alert, Badge, Button, NumberInput, Table, TextInput } from "@mantine/core";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import LayoutBox from "@/components/ui/layout-box";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import { getReadyBomDemotionWarning } from "@/lib/constants/enums/product-bom-status";
import DataSelect from "@/components/ui/data-select";
import SelectMaterial from "@/components/global/selections/remote-based/select-material";
import SelectProductionSubDepartment from "@/components/global/selections/enum-based/select-production-sub-department";
import SelectMmSourcingType from "@/components/global/selections/enum-based/select-mm-sourcing-type";
import MmComponentsSection from "./mm-components-section";

export type BomDraftRow = {
  key: string;
  materialCode: string | null;
  materialTitle: string;
  materialType: MaterialType | null;
  unitOfMeasurement: MaterialUnit | null;
  unitConversions: MaterialUnitConversionSummary[];
  unit: MaterialUnit | null;
  unitPrice: number;
  quantityRequired: number | "";
  legacyQuantity: number | "" | null;
  noLongerUsed: boolean;
  mmSourcingType: MmSourcingType | null;
  notes: string;
};

export type BomDraftSubmitItem = {
  materialCode: string;
  quantityRequired: number;
  legacyQuantity: number | null;
  noLongerUsed: boolean;
  unitOfMeasurementSelected: MaterialUnit;
  mmSourcingType: MmSourcingType | null;
  notes: string | null;
};

export function createRowKey() {
  return `bom-row-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyRow(): BomDraftRow {
  return {
    key: createRowKey(),
    materialCode: null,
    materialTitle: "",
    materialType: null,
    unitOfMeasurement: null,
    unitConversions: [],
    unit: null,
    unitPrice: 0,
    quantityRequired: "",
    legacyQuantity: "",
    noLongerUsed: false,
    mmSourcingType: null,
    notes: "",
  };
}

export function mapBomItemToDraftRow(item: BomItemWithMaterial): BomDraftRow {
  return {
    key: item.id,
    materialCode: item.materialCode,
    materialTitle: item.material.title,
    materialType: item.material.materialType,
    unitOfMeasurement: item.material.unitOfMeasurement,
    unitConversions: item.material.unitConversions ?? [],
    unit: item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement,
    unitPrice: item.material.unitPrice,
    quantityRequired: item.quantityRequired,
    legacyQuantity: item.legacyQuantity ?? "",
    noLongerUsed: item.noLongerUsed,
    mmSourcingType: item.mmSourcingType,
    notes: item.notes || "",
  };
}

function DraftToggle({
  checked,
  onChange,
  label,
  ariaLabel,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`focus-visible:outline-ochre-600 inline-flex cursor-pointer items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 ${className ?? ""}`}
    >
      <span
        className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors ${
          checked ? "bg-ochre-600" : "bg-gray-200"
        }`}
      >
        <span
          className={`absolute start-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-3 rtl:-translate-x-3" : ""
          }`}
        />
      </span>
      {label ? <span className={checked ? "text-ochre-700 text-sm" : "text-sm text-gray-600"}>{label}</span> : null}
    </button>
  );
}

function showUnitSelect(row: BomDraftRow) {
  return shouldShowMaterialUnitSelect(row.materialType, row.unitConversions);
}

function getRowUnitOptions(row: BomDraftRow, locale: Locale) {
  return getMaterialUnitSelectOptions(row.unitOfMeasurement, row.unitConversions, locale);
}

function getRowFactor(row: BomDraftRow): number | null {
  if (!row.unit || !row.unitOfMeasurement) return null;
  return resolveDisplayUnit(row.unit, row.unitOfMeasurement, row.unitConversions).factor;
}

const DRAFT_COLUMN_MIN_WIDTH = {
  material: 380,
  manufacturingSource: 150,
  unit: 95,
  quantity: 112,
  legacyQuantity: 124,
  removed: 75,
  unitPrice: 140,
  lineTotal: 140,
  notes: 175,
  remove: 42,
} as const;

type DraftColumnKey = keyof typeof DRAFT_COLUMN_MIN_WIDTH;

function serializeRowsSnapshot(rows: BomDraftRow[]) {
  return JSON.stringify(
    rows.map((row) => ({
      materialCode: row.materialCode,
      unit: row.unit,
      quantityRequired: row.quantityRequired === "" ? "" : Number(row.quantityRequired),
      legacyQuantity: row.legacyQuantity === "" || row.legacyQuantity === null ? null : Number(row.legacyQuantity),
      noLongerUsed: row.noLongerUsed,
      mmSourcingType: row.mmSourcingType,
      notes: row.notes.trim(),
    })),
  );
}

export default function BomDraftForm({
  mode,
  title,
  subTitle,
  cancelHref,
  initialDepartment,
  initialRows,
  lockDepartment = false,
  excludeDepartments = [],
  departmentsWithBom = [],
  isSubmitting,
  submitError,
  warnReadyDemotion = false,
  onSubmit,
}: {
  mode: "create" | "edit";
  title: string;
  subTitle?: string;
  cancelHref: string;
  initialDepartment: string | null;
  initialRows: BomDraftRow[];
  lockDepartment?: boolean;
  excludeDepartments?: ProductionSubDepartment[];
  departmentsWithBom?: ProductionSubDepartment[];
  isSubmitting: boolean;
  submitError?: unknown;
  /** When true, the confirm modal mentions demotion from ready to in review. */
  warnReadyDemotion?: boolean;
  onSubmit: (payload: { productionSubDepartment: ProductionSubDepartment; items: BomDraftSubmitItem[] }) => Promise<void>;
}) {
  const { locale, translate, translation } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const router = useRouter();
  const privateRequest = usePrivateRequest();

  const [rows, setRows] = useState<BomDraftRow[]>(initialRows);
  const [showLegacyQuantity, setShowLegacyQuantity] = useState(false);
  const [productionSubDepartment, setProductionSubDepartment] = useState<string | null>(initialDepartment);
  const [validationError, setValidationError] = useState("");
  const [duplicateCodes, setDuplicateCodes] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [pendingFocus, setPendingFocus] = useState<{ rowKey: string; field: "material" | "qty" } | null>(null);
  const [confirmOpened, { open: openConfirm, close: closeConfirm }] = useDisclosure(false);
  const tableRef = useRef<HTMLDivElement>(null);

  const initialRowsSnapshot = useMemo(() => serializeRowsSnapshot(initialRows), [initialRows]);
  const departmentsWithBomSet = useMemo(() => new Set(departmentsWithBom), [departmentsWithBom]);
  const selectedDepartmentHasBom =
    mode === "create" &&
    !!productionSubDepartment &&
    departmentsWithBomSet.has(productionSubDepartment as ProductionSubDepartment);

  const error = validationError || (submitError ? getErrorMessage(locale, submitError) : "");
  const currency = translation.currency;

  const isDirty = useMemo(() => {
    if (mode === "edit") {
      return productionSubDepartment !== initialDepartment || serializeRowsSnapshot(rows) !== initialRowsSnapshot;
    }

    return (
      productionSubDepartment !== null ||
      rows.length > 1 ||
      rows.some(
        (row) =>
          !!row.materialCode ||
          row.quantityRequired !== "" ||
          row.legacyQuantity !== "" ||
          row.noLongerUsed ||
          row.notes.trim() !== "",
      )
    );
  }, [mode, productionSubDepartment, initialDepartment, rows, initialRowsSnapshot]);

  const [confirmNavigation, unsavedChangesModal] = useUnsavedChangesWarning(isDirty && !submitted);

  const usedMaterialCodes = useMemo(
    () => rows.map((row) => row.materialCode).filter((code): code is string => !!code),
    [rows],
  );

  const mmRows = useMemo(
    () =>
      rows.filter(
        (row): row is BomDraftRow & { materialCode: string; materialType: MaterialType } =>
          !!row.materialCode &&
          row.materialType !== null &&
          isManufacturedMaterial(row.materialType) &&
          usesMmRecipe(row.mmSourcingType),
      ),
    [rows],
  );

  const grandTotal = useMemo(
    () =>
      rows.reduce((sum, row) => {
        const factor = getRowFactor(row);
        if (factor == null) return sum;
        const qty = typeof row.quantityRequired === "number" ? row.quantityRequired : 0;
        return sum + qty * toDisplayUnitPrice(row.unitPrice, factor);
      }, 0),
    [rows],
  );

  function updateRow(key: string, patch: Partial<BomDraftRow>) {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function handleMaterialSelect(key: string, material: MaterialWithUnitConversionsSelection | null) {
    updateRow(key, {
      materialCode: material?.code ?? null,
      materialTitle: material?.title ?? "",
      materialType: material?.materialType ?? null,
      unitOfMeasurement: material?.unitOfMeasurement ?? null,
      unitConversions: material?.unitConversions ?? [],
      unit: getInitialMaterialUnit(material),
      unitPrice: material?.unitPrice ?? 0,
      mmSourcingType: null,
    });
    setDuplicateCodes(new Set());
    setValidationError("");
    if (material) setPendingFocus({ rowKey: key, field: "qty" });
  }

  useEffect(() => {
    const incomplete = rows.filter((row) => row.materialCode && !row.materialType);
    if (incomplete.length === 0) return;

    let cancelled = false;

    Promise.all(
      incomplete.map(async (row) => {
        try {
          const material = await materialsApi.get({ privateRequest, code: row.materialCode! });
          if (!cancelled) handleMaterialSelect(row.key, material);
        } catch {
          // Leave the row as-is; user can re-select the material.
        }
      }),
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.map((row) => `${row.key}:${row.materialCode}:${row.materialType}`).join("|")]);

  function addRow() {
    const newRow = createEmptyRow();
    setRows((prev) => [...prev, newRow]);
    setPendingFocus({ rowKey: newRow.key, field: "material" });
  }

  function removeRow(key: string) {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((row) => row.key !== key)));
    setDuplicateCodes(new Set());
  }

  useEffect(() => {
    if (!pendingFocus) return;

    const selector =
      pendingFocus.field === "material"
        ? `[data-bom-row-key="${pendingFocus.rowKey}"] input`
        : `[data-bom-qty-key="${pendingFocus.rowKey}"] input`;

    const input = tableRef.current?.querySelector<HTMLInputElement>(selector);
    input?.focus();
    input?.select?.();
    setPendingFocus(null);
  }, [pendingFocus, rows]);

  function isOpenListboxTarget(target: EventTarget | null) {
    if (!(target instanceof Element)) return false;
    return target.closest('[aria-expanded="true"]') !== null;
  }

  // Option to pick when Enter is pressed in an open material dropdown: hovered, then arrow-highlighted, then first.
  function getOpenMaterialOption(target: EventTarget | null) {
    if (!(target instanceof Element) || !target.closest("[data-bom-row-key]")) return null;

    const input = target.closest("[data-expanded]");
    const listId = input?.getAttribute("aria-controls");
    const list = listId ? document.getElementById(listId) : null;
    if (!list) return null;

    const enabled = ":not([data-combobox-disabled])";
    return (
      list.querySelector<HTMLElement>(`[data-combobox-option]:hover${enabled}`) ??
      list.querySelector<HTMLElement>(`[data-combobox-selected]${enabled}`) ??
      list.querySelector<HTMLElement>(`[data-combobox-option]${enabled}`)
    );
  }

  function handleTableKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    if ((e.target as HTMLElement).closest("button")) return;

    const openOption = getOpenMaterialOption(e.target);
    if (openOption) {
      e.preventDefault();
      e.stopPropagation();
      openOption.click();
      return;
    }

    if (isOpenListboxTarget(e.target)) return;

    e.preventDefault();
    e.stopPropagation();
    addRow();
  }

  function handleSubmit(e?: React.FormEvent | React.MouseEvent) {
    e?.preventDefault();
    setValidationError("");
    setDuplicateCodes(new Set());

    if (!productionSubDepartment) {
      return setValidationError(translate("Please select a production department.", "يرجى اختيار قسم الانتاج."));
    }

    if (selectedDepartmentHasBom) {
      return setValidationError(
        translate("A BOM already exists for this production department.", "توجد بالفعل قائمة مواد لقسم الانتاج هذا."),
      );
    }

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const rowLabel = translate(`Row ${index + 1}`, `الصف ${index + 1}`);

      if (!row.materialCode)
        return setValidationError(translate(`${rowLabel}: please select a material.`, `${rowLabel}: يرجى اختيار مادة.`));

      if (!row.unit) {
        const materialName = row.materialTitle || row.materialCode;
        return setValidationError(
          translate(
            `${rowLabel}: please select the unit for material ${materialName}.`,
            `${rowLabel}: يرجى اختيار الوحدة للمادة ${materialName}.`,
          ),
        );
      }

      if (row.quantityRequired === "")
        return setValidationError(translate(`${rowLabel}: quantity is required.`, `${rowLabel}: الكمية مطلوبة.`));

      const qty = Number(row.quantityRequired);
      if (Number.isNaN(qty))
        return setValidationError(
          translate(`${rowLabel}: quantity must be a valid number.`, `${rowLabel}: يجب أن تكون الكمية رقماً صالحاً.`),
        );

      if (qty < 0)
        return setValidationError(
          translate(`${rowLabel}: quantity cannot be negative.`, `${rowLabel}: لا يمكن أن تكون الكمية سالبة.`),
        );

      const legacyQtyVal = row.legacyQuantity !== "" && row.legacyQuantity !== null ? Number(row.legacyQuantity) : null;

      if (legacyQtyVal !== null) {
        if (Number.isNaN(legacyQtyVal)) {
          return setValidationError(
            translate(
              `${rowLabel}: legacy quantity must be a valid number.`,
              `${rowLabel}: يجب أن تكون الكمية القديمة رقماً صالحاً.`,
            ),
          );
        }
        if (legacyQtyVal < 0) {
          return setValidationError(
            translate(
              `${rowLabel}: legacy quantity cannot be negative.`,
              `${rowLabel}: لا يمكن أن تكون الكمية القديمة سالبة.`,
            ),
          );
        }
      }

      if (row.noLongerUsed) {
        if (legacyQtyVal === null || legacyQtyVal <= 0) {
          return setValidationError(
            translate(
              `${rowLabel}: a line that is no longer used needs a legacy quantity greater than 0.`,
              `${rowLabel}: البند الذي لم يعد مستخدماً يحتاج كمية قديمة أكبر من 0.`,
            ),
          );
        }
      } else if (qty <= 0) {
        return setValidationError(
          translate(
            `${rowLabel}: quantity must be greater than 0, or mark the line as no longer used.`,
            `${rowLabel}: يجب أن تكون الكمية أكبر من 0، أو علّم البند بأنه لم يعد مستخدماً.`,
          ),
        );
      }

      if (row.materialType && isManufacturedMaterial(row.materialType) && !row.mmSourcingType) {
        return setValidationError(
          translate(`${rowLabel}: please select a manufacturing source.`, `${rowLabel}: يرجى اختيار مصدر التصنيع.`),
        );
      }
    }

    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const row of rows) {
      const materialCode = row.materialCode!;
      if (seen.has(materialCode)) duplicates.add(materialCode);
      else seen.add(materialCode);
    }

    if (duplicates.size > 0) {
      setDuplicateCodes(duplicates);
      return setValidationError(
        translate("Duplicate materials are not allowed in the same BOM.", "لا يُسمح بتكرار المواد في نفس قائمة المواد."),
      );
    }

    openConfirm();
  }

  async function handleConfirmSubmit() {
    try {
      await onSubmit({
        productionSubDepartment: productionSubDepartment as ProductionSubDepartment,
        items: rows.map((row) => ({
          materialCode: row.materialCode!,
          quantityRequired: row.noLongerUsed ? 0 : Number(row.quantityRequired),
          legacyQuantity: row.legacyQuantity === "" || row.legacyQuantity === null ? null : Number(row.legacyQuantity),
          noLongerUsed: row.noLongerUsed,
          unitOfMeasurementSelected: row.unit as MaterialUnit,
          mmSourcingType: row.materialType && isManufacturedMaterial(row.materialType) ? row.mmSourcingType : null,
          notes: row.notes.trim() || null,
        })),
      });
      setSubmitted(true);
    } catch {
      // Parent surfaces the error via submitError; keep the modal open.
    }
  }

  const draftColumns: { key: DraftColumnKey; label: string; align?: "center" }[] = [
    { key: "material", label: translate("Material", "المادة") },
    { key: "manufacturingSource", label: translate("Manufacturing Source", "مصدر التصنيع") },
    { key: "unit", label: translate("Unit", "الوحدة") },
    { key: "quantity", label: translate("Quantity", "الكمية") },
    ...(showLegacyQuantity
      ? [
          { key: "legacyQuantity" as const, label: translate("Legacy Qty", "الكمية القديمة") },
          { key: "removed" as const, label: translate("Removed", "تم إلغاءه"), align: "center" as const },
        ]
      : []),
    { key: "unitPrice", label: `${translate("Unit Price", "سعر الوحدة")} (${currency})` },
    { key: "lineTotal", label: `${translate("Line Total", "إجمالي البند")} (${currency})` },
    { key: "notes", label: translate("Notes", "الملاحظات") },
    { key: "remove", label: "", align: "center" },
  ];
  const draftTableMinWidth = draftColumns.reduce((sum, column) => sum + DRAFT_COLUMN_MIN_WIDTH[column.key], 0);

  const submitLabel =
    mode === "edit" ? translate("Update BOM", "تحديث قائمة المواد") : translate("Create BOM", "إنشاء قائمة المواد");

  const confirmTitle =
    mode === "edit"
      ? translate("Confirm update BOM", "تأكيد تحديث قائمة المواد")
      : translate("Confirm create BOM", "تأكيد إنشاء قائمة المواد");

  const confirmMessage =
    mode === "edit"
      ? translate("Are you sure you want to update this BOM?", "هل أنت متأكد من تحديث قائمة المواد هذه؟")
      : translate("Are you sure you want to create this BOM?", "هل أنت متأكد من إنشاء قائمة المواد هذه؟");

  const confirmActionLabel =
    mode === "edit"
      ? warnReadyDemotion
        ? translate("Update anyway", "تحديث على أي حال")
        : translate("Confirm & Update", "تأكيد وتحديث")
      : warnReadyDemotion
        ? translate("Create anyway", "إنشاء على أي حال")
        : translate("Confirm & Create", "تأكيد وإنشاء");

  return (
    <LayoutBox
      header={{
        title,
        subTitle,
        backLink: true,
        confirmNavigate: confirmNavigation,
      }}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <SelectProductionSubDepartment
              value={productionSubDepartment}
              setValue={setProductionSubDepartment}
              label={translate("Production Department", "قسم الانتاج")}
              placeholder={translate("Select department", "اختر القسم")}
              excludeValues={excludeDepartments}
              required
              disabled={lockDepartment}
            />
          </div>
          <DraftToggle
            checked={showLegacyQuantity}
            onChange={setShowLegacyQuantity}
            label={translate("Legacy comparison", "المقارنة مع الكميات القديمة")}
            className="mb-2"
          />
        </div>

        <div ref={tableRef} className="w-full max-w-full overflow-x-auto rounded-xl" onKeyDownCapture={handleTableKeyDown}>
          <Table
            withColumnBorders
            className="table-fixed"
            style={{ width: "100%", minWidth: draftTableMinWidth }}
            horizontalSpacing="xs"
            verticalSpacing="xs"
          >
            <colgroup>
              {draftColumns.map((column) => (
                <col key={column.key} style={{ width: DRAFT_COLUMN_MIN_WIDTH[column.key] }} />
              ))}
            </colgroup>
            <Table.Thead className="bg-gray-50">
              <Table.Tr className="min-h-9">
                {draftColumns.map((column) => (
                  <Table.Th
                    key={column.key}
                    style={{ minWidth: DRAFT_COLUMN_MIN_WIDTH[column.key], whiteSpace: "nowrap" }}
                    className={`text-xs font-medium tracking-wide whitespace-nowrap text-gray-500 uppercase ${
                      column.align === "center" ? "text-center" : ""
                    }`}
                  >
                    {column.label}
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => {
                const quantity = typeof row.quantityRequired === "number" ? row.quantityRequired : null;
                const factor = getRowFactor(row);
                const displayUnitPrice = factor != null ? toDisplayUnitPrice(row.unitPrice, factor) : null;
                const lineTotal = quantity !== null && displayUnitPrice !== null ? quantity * displayUnitPrice : null;
                const isDuplicate = !!row.materialCode && duplicateCodes.has(row.materialCode);
                const isMmRow = !!row.materialType && isManufacturedMaterial(row.materialType);

                return (
                  <Table.Tr
                    key={row.key}
                    className={isDuplicate ? "bg-clay-50/70" : row.noLongerUsed ? "bg-ochre-50/70" : undefined}
                  >
                    <Table.Td data-bom-row-key={row.key} className="transition-colors focus-within:bg-teal-50/60">
                      <SelectMaterial
                        value={row.materialCode}
                        setValue={(next) => {
                          const resolved = typeof next === "function" ? next(row.materialCode) : next;
                          if (!resolved) handleMaterialSelect(row.key, null);
                          else updateRow(row.key, { materialCode: resolved });
                        }}
                        onMaterialSelect={(material) => handleMaterialSelect(row.key, material)}
                        excludeCodes={usedMaterialCodes.filter((c) => c !== row.materialCode)}
                        placeholder={translate("Enter material...", "أدخل المادة...")}
                        variant="unstyled"
                        radius={0}
                        styles={{ input: { minHeight: 0, height: "auto", padding: 0 } }}
                        withBrowseModal
                      />
                    </Table.Td>
                    <Table.Td className="transition-colors focus-within:bg-teal-50/60">
                      {isMmRow ? (
                        <SelectMmSourcingType
                          value={row.mmSourcingType}
                          setValue={(next) => {
                            const resolved = typeof next === "function" ? next(row.mmSourcingType) : next;
                            updateRow(row.key, { mmSourcingType: (resolved as MmSourcingType | null) ?? null });
                          }}
                          placeholder={translate("Select source", "اختر المصدر")}
                          variant="unstyled"
                          radius={0}
                          clearable={false}
                          styles={{ input: { minHeight: 0, height: "auto", padding: 0, cursor: "pointer" } }}
                        />
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </Table.Td>
                    <Table.Td
                      className={`transition-colors focus-within:bg-teal-50/60${
                        showUnitSelect(row) && row.materialCode && !row.unit ? "bg-clay-50" : ""
                      }`}
                    >
                      {showUnitSelect(row) ? (
                        <DataSelect
                          value={row.unit}
                          setValue={(next) => {
                            const resolved = typeof next === "function" ? next(row.unit) : next;
                            updateRow(row.key, { unit: (resolved as MaterialUnit | null) ?? null });
                          }}
                          data={getRowUnitOptions(row, locale)}
                          variant="unstyled"
                          radius={0}
                          searchable
                          clearable
                          error={!!row.materialCode && !row.unit}
                          placeholder={translate("Select unit", "اختر الوحدة")}
                          styles={{ input: { minHeight: 0, height: "auto", padding: 0, cursor: "pointer" } }}
                        />
                      ) : (
                        <span className="text-sm text-gray-600">
                          {row.unit ? getMaterialUnitLabel(row.unit, locale) : ""}
                        </span>
                      )}
                    </Table.Td>
                    <Table.Td data-bom-qty-key={row.key} className="transition-colors focus-within:bg-teal-50/60">
                      <NumberInput
                        value={row.quantityRequired}
                        onChange={(value) => {
                          const next = value === "" ? "" : Number(value);
                          updateRow(row.key, {
                            quantityRequired: next,
                            noLongerUsed: row.noLongerUsed && next !== 0 && next !== "" ? false : row.noLongerUsed,
                          });
                        }}
                        min={0}
                        allowNegative={false}
                        decimalScale={6}
                        hideControls
                        disabled={showLegacyQuantity && row.noLongerUsed}
                        variant="unstyled"
                        radius={0}
                        placeholder={translate("Enter quantity", "أدخل الكمية")}
                        styles={{ input: { minHeight: 0, height: "auto", padding: 0 } }}
                      />
                    </Table.Td>
                    {showLegacyQuantity && (
                      <Table.Td className="transition-colors focus-within:bg-teal-50/60">
                        <NumberInput
                          value={row.legacyQuantity ?? ""}
                          onChange={(value) => updateRow(row.key, { legacyQuantity: value === "" ? "" : Number(value) })}
                          min={0}
                          allowNegative={false}
                          decimalScale={6}
                          hideControls
                          variant="unstyled"
                          radius={0}
                          placeholder={row.noLongerUsed ? translate("Required", "مطلوب") : translate("Optional", "اختياري")}
                          styles={{ input: { minHeight: 0, height: "auto", padding: 0 } }}
                        />
                      </Table.Td>
                    )}
                    {showLegacyQuantity && (
                      <Table.Td>
                        <div className="flex justify-center">
                          <DraftToggle
                            checked={row.noLongerUsed}
                            ariaLabel={translate("No longer used", "لم يعد مستخدماً")}
                            onChange={(checked) =>
                              updateRow(row.key, {
                                noLongerUsed: checked,
                                quantityRequired: checked ? 0 : row.quantityRequired === 0 ? "" : row.quantityRequired,
                              })
                            }
                          />
                        </div>
                      </Table.Td>
                    )}
                    <Table.Td>
                      <span className="text-sm text-gray-600">
                        {row.materialCode && displayUnitPrice !== null ? formatMoney(displayUnitPrice) : ""}
                      </span>
                    </Table.Td>
                    <Table.Td>
                      <span className="text-sm font-medium text-gray-600">
                        {lineTotal !== null ? formatMoney(lineTotal) : ""}
                      </span>
                    </Table.Td>
                    <Table.Td className="transition-colors focus-within:bg-teal-50/60">
                      <TextInput
                        value={row.notes}
                        onChange={(e) => updateRow(row.key, { notes: e.target.value })}
                        placeholder={translate("Optional", "اختياري")}
                        variant="unstyled"
                        radius={0}
                        styles={{ input: { minHeight: 0, height: "auto", padding: 0 } }}
                      />
                    </Table.Td>
                    <Table.Td className="px-0">
                      <div className="flex justify-center">
                        <Button
                          type="button"
                          variant="subtle"
                          color="gray"
                          size="xs"
                          radius="md"
                          p={4}
                          disabled={rows.length <= 1}
                          onClick={() => removeRow(row.key)}
                          title={translate("Remove row", "حذف الصف")}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
            <Table.Tfoot className="bg-gray-50">
              <Table.Tr className="h-9">
                <Table.Td>
                  <Button
                    type="button"
                    variant="light"
                    color="teal"
                    radius="md"
                    size="xs"
                    leftSection={<Plus size={14} />}
                    onClick={addRow}
                  >
                    {translate("Add Row", "إضافة صف")}
                  </Button>
                </Table.Td>
                <Table.Td />
                <Table.Td />
                {showLegacyQuantity && <Table.Td />}
                {showLegacyQuantity && <Table.Td />}
                <Table.Td />
                <Table.Td>
                  <Badge size="sm" variant="light" color="dark" radius="md">
                    {translate("Total", "الإجمالي")}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <span className="text-sm font-semibold text-gray-800">{formatMoney(grandTotal)}</span>
                </Table.Td>
                <Table.Td />
                <Table.Td />
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </div>

        {error && !confirmOpened && <ErrorAlert error={error} />}

        <MmComponentsSection mmRows={mmRows} />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            {translate(
              "Add all materials required to manufacture one unit of this dimension.",
              "أضف كل المواد المطلوبة لتصنيع وحدة واحدة من هذا المقاس.",
            )}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="light"
              color="dark"
              radius="md"
              onClick={() => {
                confirmNavigation(() => router.push(getLocalizedHref(cancelHref)));
              }}
            >
              {translation.cancel}
            </Button>
            <Button type="button" radius="md" color="teal" disabled={isSubmitting} onClick={handleSubmit}>
              {submitLabel}
            </Button>
          </div>
        </div>
      </form>

      <Modal
        opened={confirmOpened}
        onClose={() => {
          if (!isSubmitting) closeConfirm();
        }}
        title={confirmTitle}
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-[1.75] text-gray-700">{confirmMessage}</p>
          {warnReadyDemotion && (
            <Alert color="ochre" variant="light" radius="md" icon={<AlertTriangle size={16} />}>
              <p className="text-sm leading-[1.75]">{getReadyBomDemotionWarning(translate)}</p>
            </Alert>
          )}
          <div className="flex gap-2">
            <Button variant="light" color="dark" radius="md" onClick={closeConfirm} disabled={isSubmitting} fullWidth>
              {translation.cancel}
            </Button>
            <Button
              radius="md"
              color={warnReadyDemotion ? "ochre" : "teal"}
              loading={isSubmitting}
              onClick={handleConfirmSubmit}
              fullWidth
            >
              {confirmActionLabel}
            </Button>
          </div>
          {error && <ErrorAlert error={error} />}
        </div>
      </Modal>
      {unsavedChangesModal}
    </LayoutBox>
  );
}
