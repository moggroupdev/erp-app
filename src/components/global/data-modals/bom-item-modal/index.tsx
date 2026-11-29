"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDisclosure } from "@mantine/hooks";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import bomsApi from "@/lib/api/boms";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import { queryKeys } from "@/lib/api/query-keys";
import { isManufacturedMaterial } from "@/lib/constants/enums/material-types";
import { isPurchasedMmSourcing, type MmSourcingType } from "@/lib/constants/enums/mm-sourcing-types";
import { getMaterialUnitSelectOptions, type MaterialUnit } from "@/lib/constants/enums/material-units";
import type { ProductionSubDepartment } from "@/lib/constants/enums/production-sub-departments";
import { PRODUCT_BOM_STATUSES, type ProductBomStatus } from "@/lib/constants/enums/product-bom-status";
import { getInitialMaterialUnit, shouldShowMaterialUnitSelect } from "@/lib/helpers/unit-conversion";
import type { BomItemWithMaterial } from "@/types/bom";
import type { MaterialWithUnitConversionsSelection } from "@/types/material";
import { Alert, Button, Checkbox, NumberInput, Textarea } from "@mantine/core";
import { Info } from "lucide-react";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import ReadyBomDemotionConfirmModal from "@/components/ui/ready-bom-demotion-confirm-modal";
import DataSelect from "@/components/ui/data-select";
import SelectMaterial from "@/components/global/selections/remote-based/select-material";
import SelectProductionSubDepartment from "@/components/global/selections/enum-based/select-production-sub-department";
import SelectMmSourcingType from "@/components/global/selections/enum-based/select-mm-sourcing-type";

export default function BomItemModal({
  opened,
  close,
  dimensionId,
  itemToUpdate,
  setItemToUpdate,
  existingItems = [],
  bomStatus,
}: {
  opened: boolean;
  close: () => void;
  dimensionId: string;
  itemToUpdate: BomItemWithMaterial | null;
  setItemToUpdate: React.Dispatch<React.SetStateAction<BomItemWithMaterial | null>>;
  existingItems?: BomItemWithMaterial[];
  bomStatus?: ProductBomStatus;
}) {
  const { locale, translate, translation } = useI18n();

  const queryClient = useQueryClient();
  const privateRequest = usePrivateRequest();
  const [validationError, setValidationError] = useState("");
  const [demotionConfirmOpened, { open: openDemotionConfirm, close: closeDemotionConfirm }] = useDisclosure(false);

  const [materialCode, setMaterialCode] = useState<string | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialWithUnitConversionsSelection | null>(null);
  const [unit, setUnit] = useState<string | null>(null);
  const [quantityRequired, setQuantityRequired] = useState<number | string>("");
  const [legacyQuantity, setLegacyQuantity] = useState<number | string | null>(null);
  const [showLegacyQuantity, setShowLegacyQuantity] = useState(false);
  const [noLongerUsed, setNoLongerUsed] = useState(false);
  const [productionSubDepartment, setProductionSubDepartment] = useState<string | null>(null);
  const [mmSourcingType, setMmSourcingType] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  const isUpdate = !!itemToUpdate;
  const activeMaterial = selectedMaterial ?? itemToUpdate?.material;
  const baseUnit = activeMaterial?.unitOfMeasurement ?? null;
  const unitConversions = activeMaterial?.unitConversions ?? [];
  const materialType = activeMaterial?.materialType ?? null;
  const showUnitSelect = shouldShowMaterialUnitSelect(materialType, unitConversions);
  const isMmMaterial = !!materialType && isManufacturedMaterial(materialType);

  const departmentMaterialCodes = useMemo(() => {
    if (!productionSubDepartment) return [];
    return existingItems
      .filter((item) => item.productionSubDepartment === productionSubDepartment && item.id !== itemToUpdate?.id)
      .map((item) => item.materialCode);
  }, [productionSubDepartment, existingItems, itemToUpdate?.id]);

  const unitOptions = useMemo(
    () => getMaterialUnitSelectOptions(baseUnit, unitConversions, locale),
    [baseUnit, unitConversions, locale],
  );

  function reset() {
    setMaterialCode(null);
    setSelectedMaterial(null);
    setUnit(null);
    setQuantityRequired("");
    setLegacyQuantity(null);
    setShowLegacyQuantity(false);
    setNoLongerUsed(false);
    setProductionSubDepartment(null);
    setMmSourcingType(null);
    setNotes("");
  }

  const initialEditValues = useMemo(() => {
    if (!itemToUpdate) return null;

    return {
      materialCode: itemToUpdate.materialCode,
      unit: itemToUpdate.unitOfMeasurementSelected ?? itemToUpdate.material.unitOfMeasurement,
      quantityRequired: itemToUpdate.quantityRequired,
      legacyQuantity: itemToUpdate.legacyQuantity,
      noLongerUsed: itemToUpdate.noLongerUsed,
      productionSubDepartment: itemToUpdate.productionSubDepartment,
      mmSourcingType: itemToUpdate.mmSourcingType,
      notes: itemToUpdate.notes,
    };
  }, [itemToUpdate]);

  useEffect(() => {
    if (initialEditValues) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMaterialCode(initialEditValues.materialCode);
      setSelectedMaterial(null);
      setQuantityRequired(initialEditValues.quantityRequired);
      setLegacyQuantity(initialEditValues.legacyQuantity ?? null);
      setShowLegacyQuantity(initialEditValues.noLongerUsed);
      setNoLongerUsed(initialEditValues.noLongerUsed);
      setProductionSubDepartment(initialEditValues.productionSubDepartment);
      setMmSourcingType(initialEditValues.mmSourcingType);
      setNotes(initialEditValues.notes || "");
      setUnit(initialEditValues.unit);
    } else reset();
  }, [initialEditValues]);

  const resolvedMmSourcingType = isMmMaterial ? (mmSourcingType as MmSourcingType | null) : null;

  const mutation = useMutation({
    mutationFn: async () => {
      const resolvedLegacyQuantity = legacyQuantity !== null && legacyQuantity !== "" ? Number(legacyQuantity) : null;
      const dto = {
        materialCode: materialCode!,
        quantityRequired: noLongerUsed ? 0 : Number(quantityRequired),
        unitOfMeasurementSelected: unit as MaterialUnit,
        productionSubDepartment: productionSubDepartment as ProductionSubDepartment,
        mmSourcingType: resolvedMmSourcingType,
        legacyQuantity: resolvedLegacyQuantity,
        noLongerUsed,
        notes: notes.trim() || null,
      };

      if (itemToUpdate) {
        return await bomsApi.updateItem({
          privateRequest,
          itemId: itemToUpdate.id,
          dto,
        });
      }

      return await bomsApi.appendItem({
        privateRequest,
        dimensionId,
        dto,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.boms.detail(dimensionId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success(
        isUpdate
          ? translate("BOM item updated successfully.", "تم تحديث بند قائمة المواد بنجاح.")
          : translate("BOM item added successfully.", "تمت إضافة بند قائمة المواد بنجاح."),
      );
      handleClose();
    },
  });

  const error = validationError || (mutation.error ? getErrorMessage(locale, mutation.error) : "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError("");

    if (!materialCode) {
      return setValidationError(translate("Please select a material.", "يرجى اختيار مادة."));
    }

    if (!productionSubDepartment) {
      return setValidationError(translate("Please select a production department.", "يرجى اختيار قسم الانتاج."));
    }

    if (!unit) {
      return setValidationError(translate("Please select a unit.", "يرجى اختيار وحدة قياس."));
    }

    if (isMmMaterial && !mmSourcingType) {
      return setValidationError(translate("Please select a manufacturing source.", "يرجى اختيار مصدر التصنيع."));
    }

    const normalizedQuantity = noLongerUsed ? 0 : Number(quantityRequired);
    if (!noLongerUsed && (Number.isNaN(normalizedQuantity) || normalizedQuantity <= 0)) {
      return setValidationError(
        translate(
          "Quantity must be greater than 0, or mark the line as no longer used.",
          "يجب أن تكون الكمية أكبر من 0، أو علّم البند بأنه لم يعد مستخدماً.",
        ),
      );
    }

    const normalizedLegacy = legacyQuantity !== null && legacyQuantity !== "" ? Number(legacyQuantity) : null;
    if (normalizedLegacy !== null && (Number.isNaN(normalizedLegacy) || normalizedLegacy < 0)) {
      return setValidationError(
        translate("Legacy quantity must be a non-negative number.", "يجب أن تكون الكمية القديمة رقماً غير سالب."),
      );
    }

    if (noLongerUsed && (normalizedLegacy === null || normalizedLegacy <= 0)) {
      return setValidationError(
        translate(
          "A line that is no longer used needs a legacy quantity greater than 0.",
          "البند الذي لم يعد مستخدماً يحتاج كمية قديمة أكبر من 0.",
        ),
      );
    }

    if (bomStatus === PRODUCT_BOM_STATUSES.READY) {
      openDemotionConfirm();
      return;
    }

    mutation.mutate();
  }

  function handleClose() {
    closeDemotionConfirm();
    close();
    setTimeout(() => {
      setValidationError("");
      mutation.reset();
      setItemToUpdate(null);
      reset();
    }, 250);
  }

  const title = isUpdate
    ? translate("Edit BOM Item", "تعديل بند قائمة المواد")
    : translate("Add BOM Item", "إضافة بند لقائمة المواد");

  const isDataChanged = initialEditValues
    ? materialCode !== initialEditValues.materialCode ||
      formatQuantity(Number(noLongerUsed ? 0 : quantityRequired)) !== formatQuantity(initialEditValues.quantityRequired) ||
      (legacyQuantity !== null && legacyQuantity !== "" ? Number(legacyQuantity) : null) !==
        initialEditValues.legacyQuantity ||
      noLongerUsed !== initialEditValues.noLongerUsed ||
      productionSubDepartment !== initialEditValues.productionSubDepartment ||
      unit !== initialEditValues.unit ||
      (mmSourcingType ?? null) !== (initialEditValues.mmSourcingType ?? null) ||
      (notes.trim() || null) !== initialEditValues.notes
    : true;

  const normalizedQty = noLongerUsed ? 0 : quantityRequired !== "" ? Number(quantityRequired) : NaN;
  const normalizedLegacyQty = legacyQuantity !== null && legacyQuantity !== "" ? Number(legacyQuantity) : null;
  const quantityOk = noLongerUsed
    ? normalizedLegacyQty !== null && normalizedLegacyQty > 0
    : !Number.isNaN(normalizedQty) && normalizedQty > 0;
  const isReadyToSubmit =
    !!materialCode &&
    quantityOk &&
    !!productionSubDepartment &&
    !!unit &&
    (!isMmMaterial || !!mmSourcingType) &&
    isDataChanged;

  return (
    <>
    <Modal opened={opened} onClose={handleClose} title={title} size="lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <SelectMaterial
          value={materialCode}
          setValue={setMaterialCode}
          onMaterialSelect={(material) => {
            setSelectedMaterial(material);
            setUnit(getInitialMaterialUnit(material));
            setMmSourcingType(null);
          }}
          excludeCodes={departmentMaterialCodes}
          label={translate("Material", "المادة")}
          placeholder={translate("Search material by name or code", "ابحث عن مادة بالاسم أو الكود")}
          required
          withBrowseModal
        />

        {isMmMaterial && (
          <>
            <SelectMmSourcingType
              value={mmSourcingType}
              setValue={setMmSourcingType}
              label={translate("Manufacturing Source", "مصدر التصنيع")}
              placeholder={translate("Select source", "اختر المصدر")}
              required
              clearable={false}
            />

            {isPurchasedMmSourcing(mmSourcingType as MmSourcingType | null) && (
              <Alert color="haze" variant="light" radius="md" icon={<Info size={16} />}>
                <p className="text-sm leading-[1.75]">
                  {translate(
                    "This manufactured material will be treated like a normal material in this BOM. Its recipe components will not be expanded, and raw-material costs from its bill of materials will not be included; only this material's own unit price is counted.",
                    "ستُعامل هذه المادة المصنّعة كأي مادة عادية في قائمة المواد هذه. لن يتم تفكيك مكوّنات وصفتها، ولن تُحتسب تكاليف المواد الأولية من قائمة موادها؛ يُحتسب سعر وحدتها فقط.",
                  )}
                </p>
              </Alert>
            )}
          </>
        )}

        <SelectProductionSubDepartment
          value={productionSubDepartment}
          setValue={setProductionSubDepartment}
          label={translate("Production Department", "قسم الانتاج")}
          placeholder={translate("Select department", "اختر القسم")}
          required
        />

        <div className={showUnitSelect ? "grid gap-3 sm:grid-cols-2" : undefined}>
          <NumberInput
            value={quantityRequired}
            onChange={setQuantityRequired}
            label={translate("Quantity Required", "الكمية المطلوبة")}
            placeholder={translate("Enter quantity", "أدخل الكمية")}
            min={0}
            allowNegative={false}
            decimalScale={6}
            required
            disabled={noLongerUsed}
            radius="md"
          />

          {showUnitSelect && (
            <DataSelect
              value={unit}
              setValue={setUnit}
              data={unitOptions}
              label={translate("Unit", "الوحدة")}
              placeholder={translate("Select unit", "اختر الوحدة")}
              required
              clearable
              error={!!materialCode && !unit}
              disabled={!baseUnit}
              searchable
            />
          )}
        </div>

        {showLegacyQuantity ? (
          <div className="flex flex-col gap-3 rounded-lg border border-gray-200 p-3">
            <Checkbox
              checked={noLongerUsed}
              onChange={(event) => {
                const checked = event.currentTarget.checked;
                setNoLongerUsed(checked);
                if (checked) setQuantityRequired(0);
                else if (Number(quantityRequired) === 0) setQuantityRequired("");
              }}
              label={translate("No longer used", "لم يعد مستخدماً")}
              description={translate(
                "Keep this line for comparison only. Quantity becomes 0 and a legacy quantity is required.",
                "أبق هذا البند للمقارنة فقط. تصبح الكمية 0 وتكون الكمية القديمة مطلوبة.",
              )}
              color="ochre"
            />
            <NumberInput
              value={legacyQuantity ?? ""}
              onChange={(value) => setLegacyQuantity(value === "" ? null : Number(value))}
              label={
                noLongerUsed
                  ? translate("Legacy Quantity", "الكمية القديمة")
                  : translate("Legacy Quantity (Optional)", "الكمية القديمة (اختياري)")
              }
              description={translate(
                "Reference quantity from legacy data for comparison only. Uses the same unit as Quantity Required.",
                "كمية مرجعية من البيانات القديمة للمقارنة فقط. تستخدم نفس وحدة الكمية المطلوبة.",
              )}
              placeholder={translate("Enter legacy quantity", "أدخل الكمية القديمة")}
              min={0}
              allowNegative={false}
              decimalScale={6}
              required={noLongerUsed}
              radius="md"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowLegacyQuantity(true)}
            className="w-fit cursor-pointer text-xs! text-gray-500 underline hover:text-gray-600"
          >
            {translate("Legacy comparison", "المقارنة مع الكميات القديمة")}
          </button>
        )}

        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          label={translate("Notes (Optional)", "الملاحظات (اختياري)")}
          placeholder={translate("Enter notes", "أدخل الملاحظات")}
          radius="md"
          autosize
        />

        <div className="flex gap-2">
          <Button onClick={handleClose} variant="light" color="dark" radius="md" fullWidth>
            {translation.cancel}
          </Button>
          <Button type="submit" loading={mutation.isPending} disabled={!isReadyToSubmit} radius="md" fullWidth>
            {title}
          </Button>
        </div>

        {error && <ErrorAlert error={error} />}
      </form>
    </Modal>

    <ReadyBomDemotionConfirmModal
      opened={demotionConfirmOpened}
      onClose={closeDemotionConfirm}
      onConfirm={() => {
        closeDemotionConfirm();
        mutation.mutate();
      }}
      isPending={mutation.isPending}
      title={
        isUpdate
          ? translate("Confirm update BOM item", "تأكيد تحديث بند قائمة المواد")
          : translate("Confirm add BOM item", "تأكيد إضافة بند قائمة المواد")
      }
      message={
        isUpdate
          ? translate("Are you sure you want to update this BOM item?", "هل أنت متأكد من تحديث بند قائمة المواد هذا؟")
          : translate("Are you sure you want to add this BOM item?", "هل أنت متأكد من إضافة بند قائمة المواد هذا؟")
      }
      confirmLabel={
        isUpdate
          ? translate("Update anyway", "تحديث على أي حال")
          : translate("Add anyway", "إضافة على أي حال")
      }
    />
    </>
  );
}
