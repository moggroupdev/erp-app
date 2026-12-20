import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n/hooks";
import type { Material, MaterialWithCreatorAndUnitConversions } from "@/types/material";
import type { MaterialType } from "@/lib/constants/enums/material-types";
import { isManufacturedMaterial, isUnitLockedToCount } from "@/lib/constants/enums/material-types";
import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import { MATERIAL_UNITS } from "@/lib/constants/enums/material-units";
import usePrivateRequest from "@/hooks/use-private-request";
import useMaterialCategories from "@/hooks/reference/use-material-categories";
import materialsApi from "@/lib/api/materials";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { TextInput, Button, Textarea, NumberInput, Alert } from "@mantine/core";
import { AlertCircle, AlertTriangle } from "lucide-react";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import SelectMaterialMain from "@/components/global/selections/reference-based/select-material-main";
import SelectMaterialSub from "@/components/global/selections/reference-based/select-material-sub";
import SelectMaterialType from "@/components/global/selections/enum-based/select-material-type";
import SelectMaterialUnit from "@/components/global/selections/enum-based/select-material-unit";

type MaterialFormEntity = Material | MaterialWithCreatorAndUnitConversions;

export type MaterialModalInitialValues = {
  title?: string;
  mainCategoryId?: string | null;
  subCategoryId?: string | null;
  materialType?: string | null;
};

export default function MaterialModal({
  opened,
  close,
  materialToUpdate,
  setMaterialToUpdate,
  isForList = false,
  initialValues,
  allowedTypes,
  onSuccess,
}: {
  opened: boolean;
  close: () => void;
  materialToUpdate: MaterialFormEntity | null;
  setMaterialToUpdate: React.Dispatch<React.SetStateAction<Material | null>>;
  isForList?: boolean;
  initialValues?: MaterialModalInitialValues;
  allowedTypes?: MaterialType[];
  onSuccess?: (material: Material) => void;
}) {
  const { locale, translate, translation } = useI18n();
  const { helpers } = useMaterialCategories();

  const queryClient = useQueryClient();
  const privateRequest = usePrivateRequest();
  const [validationError, setValidationError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mainCategoryId, setMainCategoryId] = useState<string | null>(null);
  const [subCategoryId, setSubCategoryId] = useState<string | null>(null);
  const [materialType, setMaterialType] = useState<string | null>(null);
  const [unitOfMeasurement, setUnitOfMeasurement] = useState<string | null>(null);
  const [minimumStock, setMinimumStock] = useState<number | string>("");
  const wasOpenRef = useRef(opened);
  const typeLockedToSingle = !materialToUpdate && allowedTypes?.length === 1;

  function reset() {
    setTitle("");
    setDescription("");
    setMainCategoryId(null);
    setSubCategoryId(null);
    setMaterialType(null);
    setUnitOfMeasurement(null);
    setMinimumStock("");
  }

  useEffect(() => {
    const justOpened = opened && !wasOpenRef.current;
    wasOpenRef.current = opened;

    if (materialToUpdate) {
      setTitle(materialToUpdate.title);
      setDescription(materialToUpdate.description || "");
      setSubCategoryId(materialToUpdate.subCategoryId);
      const sub = helpers.getMaterialCategorySubById(materialToUpdate.subCategoryId);
      setMainCategoryId(sub?.mainCategoryId ?? null);
      setMaterialType(materialToUpdate.materialType);
      setUnitOfMeasurement(materialToUpdate.unitOfMeasurement);
      setMinimumStock(materialToUpdate.minimumStock ?? "");
      return;
    }

    if (!justOpened) return;

    const nextSub = initialValues?.subCategoryId ?? null;
    let nextMain = initialValues?.mainCategoryId ?? null;
    if (nextSub && !nextMain) {
      nextMain = helpers.getMaterialCategorySubById(nextSub)?.mainCategoryId ?? null;
    }

    const prefilledType = initialValues?.materialType ?? (allowedTypes?.length === 1 ? allowedTypes[0] : null);
    const nextType =
      prefilledType && (!allowedTypes || allowedTypes.includes(prefilledType as MaterialType)) ? prefilledType : null;

    setTitle(initialValues?.title?.trim() ?? "");
    setDescription("");
    setMainCategoryId(nextMain);
    setSubCategoryId(nextSub);
    setMaterialType(nextType);
    setUnitOfMeasurement(null);
    setMinimumStock("");
    // Apply prefill only when the create modal opens; omit initialValues from deps so
    // later parent re-renders do not overwrite fields the user has started editing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, materialToUpdate, helpers]);

  // Count-locked types always use count. Manufactured materials default to count but can use any unit.
  useEffect(() => {
    if (!materialType) return;
    const type = materialType as MaterialType;
    if (isUnitLockedToCount(type)) {
      setUnitOfMeasurement(MATERIAL_UNITS.COUNT);
      return;
    }
    if (isManufacturedMaterial(type)) {
      setUnitOfMeasurement((current) => current ?? MATERIAL_UNITS.COUNT);
    }
  }, [materialType]);

  // Clear subcategory only when main category changes to one it no longer belongs to
  useEffect(() => {
    if (!subCategoryId || !mainCategoryId) return;
    const sub = helpers.getMaterialCategorySubById(subCategoryId);
    if (sub && sub.mainCategoryId !== mainCategoryId) setSubCategoryId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainCategoryId, subCategoryId]);

  const unitLockedToCount = !!materialType && isUnitLockedToCount(materialType as MaterialType);

  const mutation = useMutation({
    mutationFn: async () => {
      const normalizedMinimumStock =
        minimumStock === "" || minimumStock === null || minimumStock === undefined ? null : Number(minimumStock);

      if (materialToUpdate) {
        return await materialsApi.update({
          privateRequest,
          code: materialToUpdate.code,
          dto: {
            title: title.trim(),
            description: description.trim() || null,
            subCategoryId: subCategoryId!,
            unitOfMeasurement: unitOfMeasurement as MaterialUnit,
            minimumStock: normalizedMinimumStock,
          },
        });
      }

      return await materialsApi.create({
        privateRequest,
        dto: {
          title: title.trim(),
          description: description.trim() || null,
          subCategoryId: subCategoryId!,
          materialType: materialType as MaterialType,
          unitOfMeasurement: unitOfMeasurement as MaterialUnit,
          legacyCode: null,
          minimumStock: normalizedMinimumStock,
        },
      });
    },
    onSuccess: async (material) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.materials.all });
      onSuccess?.(material);
      handleClose();
    },
  });

  const error = validationError || (mutation.error ? getErrorMessage(locale, mutation.error) : "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError("");

    if (!title.trim()) return setValidationError(translate("Please enter the material title.", "يرجى إدخال عنوان المادة."));
    if (!mainCategoryId)
      return setValidationError(translate("Please select a main category.", "يرجى اختيار الفئة الرئيسية."));
    if (!subCategoryId) return setValidationError(translate("Please select a subcategory.", "يرجى اختيار الفئة الفرعية."));
    if (!materialToUpdate && !materialType)
      return setValidationError(translate("Please select a material type.", "يرجى اختيار نوع المادة."));
    if (!materialToUpdate && allowedTypes && materialType && !allowedTypes.includes(materialType as MaterialType))
      return setValidationError(translate("Please select a material type.", "يرجى اختيار نوع المادة."));
    if (!unitOfMeasurement)
      return setValidationError(translate("Please select a unit of measurement.", "يرجى اختيار وحدة القياس."));

    const normalizedMinimumStock =
      minimumStock === "" || minimumStock === null || minimumStock === undefined ? null : Number(minimumStock);
    if (normalizedMinimumStock !== null && (Number.isNaN(normalizedMinimumStock) || normalizedMinimumStock < 0)) {
      return setValidationError(
        translate("Minimum stock must be a non-negative number.", "يجب أن يكون الحد الأدنى للمخزون رقماً غير سالب."),
      );
    }

    mutation.mutate();
  }

  function handleClose() {
    close();
    setTimeout(() => {
      setValidationError("");
      mutation.reset();
      if (isForList) {
        if (materialToUpdate) setMaterialToUpdate(null);
        else reset();
      }
    }, 250);
  }

  const titleLabel = translate(
    `${materialToUpdate ? "Edit" : "Add"} Material`,
    `${materialToUpdate ? "تعديل المادة" : "إضافة مادة"}`,
  );

  const normalizedMinimumStock =
    minimumStock === "" || minimumStock === null || minimumStock === undefined ? null : Number(minimumStock);

  const isRequiredInputFilled = !!(
    title.trim() &&
    mainCategoryId &&
    subCategoryId &&
    (materialToUpdate || materialType) &&
    unitOfMeasurement
  );

  const isDataChanged = materialToUpdate
    ? title.trim() !== materialToUpdate.title ||
      (description.trim() || null) !== materialToUpdate.description ||
      subCategoryId !== materialToUpdate.subCategoryId ||
      unitOfMeasurement !== materialToUpdate.unitOfMeasurement ||
      normalizedMinimumStock !== materialToUpdate.minimumStock
    : false;

  const isReadyToSubmit = isRequiredInputFilled && (materialToUpdate ? isDataChanged : true);

  const isOldMaterial = materialToUpdate?.createdAt
    ? new Date().getTime() - new Date(materialToUpdate.createdAt).getTime() > 24 * 60 * 60 * 1000
    : false;

  return (
    <Modal opened={opened} onClose={handleClose} title={titleLabel}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <TextInput
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          label={translate("Title", "العنوان")}
          placeholder={translate("Enter material title", "أدخل عنوان المادة")}
          required
          autoFocus
          radius="md"
        />

        {!materialToUpdate && (
          <Alert radius="lg" color="haze" variant="light" icon={<AlertCircle size={16} />}>
            <p className="text-sm">
              {translate(
                "Provide a detailed title for the material to help identify it.",
                "أضف عنوانًا مفصلًا وموضحًا للمادة.",
              )}
            </p>
          </Alert>
        )}

        {isOldMaterial && (
          <Alert
            radius="lg"
            color="clay"
            variant="light"
            icon={<AlertTriangle size={16} />}
            title={translate("Warning", "تنبيه")}
          >
            <p className="text-sm">
              {translate(
                "This item may be linked to other processes, such as purchase orders, product bills of materials, and so on. Limit corrections to the description without altering the item's identity.",
                "قد تكون هذه المادة قد ارتبطت بعمليات أخرى كطلبات الشراء وقوائم مواد المنتجات وغيرها. اقتصر على تصحيح التوصيف دون تغيير هوية المادة.",
              )}
            </p>
          </Alert>
        )}

        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          label={translate("Description (Optional)", "الوصف (اختياري)")}
          placeholder={translate("Enter description", "أدخل الوصف")}
          radius="md"
          autosize
        />

        <SelectMaterialMain
          value={mainCategoryId}
          setValue={setMainCategoryId}
          label={translate("Main Category", "الفئة الرئيسية")}
          placeholder={translate("Select main category", "اختر الفئة الرئيسية")}
          searchable
          required
        />

        <SelectMaterialSub
          value={subCategoryId}
          setValue={setSubCategoryId}
          mainCategoryScope={mainCategoryId}
          label={translate("Subcategory", "الفئة الفرعية")}
          placeholder={translate("Select subcategory", "اختر الفئة الفرعية")}
          searchable
          required
        />

        {!materialToUpdate && (
          <SelectMaterialType
            value={materialType}
            setValue={setMaterialType}
            allowedTypes={allowedTypes}
            label={translate("Material Type", "نوع المادة")}
            placeholder={translate("Select material type", "اختر نوع المادة")}
            required
            disabled={typeLockedToSingle}
          />
        )}

        {!materialToUpdate && (
          <SelectMaterialUnit
            value={unitOfMeasurement}
            setValue={setUnitOfMeasurement}
            label={translate("Unit of Measurement", "وحدة القياس")}
            placeholder={translate("Select unit of measurement", "اختر وحدة القياس")}
            searchable
            required
            disabled={unitLockedToCount}
          />
        )}

        <NumberInput
          value={minimumStock}
          onChange={setMinimumStock}
          label={translate("Minimum Stock", "الحد الأدنى للمخزون (حد الطلب)")}
          placeholder={translate("Enter minimum stock", "أدخل الحد الأدنى للمخزون")}
          min={0}
          allowNegative={false}
          decimalScale={6}
          radius="md"
        />

        <div className="flex gap-2">
          <Button onClick={handleClose} variant="light" color="dark" radius="md" fullWidth>
            {translation.cancel}
          </Button>
          <Button type="submit" loading={mutation.isPending} disabled={!isReadyToSubmit} radius="md" fullWidth>
            {titleLabel}
          </Button>
        </div>

        {error && <ErrorAlert error={error} />}
      </form>
    </Modal>
  );
}
