import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import productsApi from "@/lib/api/products";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import type { CreateProductDimensionDto, ProductDimension } from "@/types/product";
import { Alert, Button, Checkbox, NumberInput, SegmentedControl, Textarea } from "@mantine/core";
import { AlertTriangle } from "lucide-react";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";

type DimensionMode = "rectangular" | "cylindrical";

export default function ProductDimensionModal({
  opened,
  close,
  productCode,
  isFirstDimension,
  dimensionToUpdate = null,
  setDimensionToUpdate,
  onCreated,
}: {
  opened: boolean;
  close: () => void;
  productCode: string;
  isFirstDimension: boolean;
  dimensionToUpdate?: ProductDimension | null;
  setDimensionToUpdate?: (dimension: ProductDimension | null) => void;
  onCreated?: (dimension: ProductDimension) => void;
}) {
  const { locale, translate, translation } = useI18n();

  const queryClient = useQueryClient();
  const privateRequest = usePrivateRequest();
  const [validationError, setValidationError] = useState("");

  const [mode, setMode] = useState<DimensionMode>("rectangular");
  const [length, setLength] = useState<number | string>("");
  const [depth, setDepth] = useState<number | string>("");
  const [diameter, setDiameter] = useState<number | string>("");
  const [height, setHeight] = useState<number | string>("");
  const [isStandard, setIsStandard] = useState(false);
  const [notes, setNotes] = useState("");

  const isEditMode = !!dimensionToUpdate;
  const hasBom = isEditMode && !!dimensionToUpdate?.hasBomItems;
  const [confirming, setConfirming] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  const initialEditNotes = dimensionToUpdate?.notes ?? null;
  const initialEditIsStandard = dimensionToUpdate?.isStandard ?? false;

  function reset() {
    setMode("rectangular");
    setLength("");
    setDepth("");
    setDiameter("");
    setHeight("");
    setIsStandard(isFirstDimension);
    setNotes("");
  }

  useEffect(() => {
    if (!opened) return;

    if (dimensionToUpdate) {
      const isRectangular = dimensionToUpdate.diameter == null;
      setMode(isRectangular ? "rectangular" : "cylindrical");
      setLength(dimensionToUpdate.length ?? "");
      setDepth(dimensionToUpdate.depth ?? "");
      setDiameter(dimensionToUpdate.diameter ?? "");
      setHeight(dimensionToUpdate.height);
      setIsStandard(dimensionToUpdate.isStandard);
      setNotes(dimensionToUpdate.notes || "");
      return;
    }

    setIsStandard(isFirstDimension);
    setNotes("");
  }, [opened, isFirstDimension, dimensionToUpdate]);

  function buildDto(): CreateProductDimensionDto {
    const isRectangular = mode === "rectangular";
    return {
      length: isRectangular ? Number(length) : null,
      depth: isRectangular ? Number(depth) : null,
      diameter: isRectangular ? null : Number(diameter),
      height: Number(height),
      isStandard,
      notes: notes.trim() || null,
    };
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      return await productsApi.addDimension({ privateRequest, code: productCode, dto: buildDto() });
    },
    onSuccess: async (dimension) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(productCode) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.dimensions(productCode) });
      if (isStandard) await queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      onCreated?.(dimension);
      handleClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!dimensionToUpdate) throw new Error("No dimension to update");
      return await productsApi.updateDimension({
        privateRequest,
        code: productCode,
        dimensionId: dimensionToUpdate.id,
        dto: buildDto(),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(productCode) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.dimensions(productCode) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.boms.detail(dimensionToUpdate!.id) });
      // Product lists embed dimensions (sizes and Standard flag).
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      handleClose();
    },
  });

  const activeMutation = isEditMode ? updateMutation : createMutation;
  const error = validationError || (activeMutation.error ? getErrorMessage(locale, activeMutation.error) : "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError("");

    const normalizedHeight = Number(height);
    if (Number.isNaN(normalizedHeight) || normalizedHeight < 0)
      return setValidationError(translate("Height must be a non-negative number.", "يجب أن يكون الارتفاع رقماً غير سالب."));

    if (mode === "rectangular") {
      const normalizedLength = Number(length);
      const normalizedDepth = Number(depth);
      if (Number.isNaN(normalizedLength) || normalizedLength < 0)
        return setValidationError(translate("Length must be a non-negative number.", "يجب أن يكون الطول رقماً غير سالب."));
      if (Number.isNaN(normalizedDepth) || normalizedDepth < 0)
        return setValidationError(translate("Depth must be a non-negative number.", "يجب أن يكون العمق رقماً غير سالب."));
    } else {
      const normalizedDiameter = Number(diameter);
      if (Number.isNaN(normalizedDiameter) || normalizedDiameter < 0)
        return setValidationError(translate("Diameter must be a non-negative number.", "يجب أن يكون القطر رقماً غير سالب."));
    }

    if (!isEditMode) return createMutation.mutate();

    // A dimension with BOM lines needs an explicit second step before saving.
    if (hasBom && !confirming) return setConfirming(true);
    updateMutation.mutate();
  }

  function handleClose() {
    close();
    setTimeout(() => {
      reset();
      setConfirming(false);
      setAcknowledged(false);
      setValidationError("");
      createMutation.reset();
      updateMutation.reset();
      setDimensionToUpdate?.(null);
    }, 250);
  }

  const title = confirming
    ? translate("Confirm dimension update", "تأكيد تحديث المقاس")
    : isEditMode
      ? translate("Edit Dimension", "تعديل المقاس")
      : translate("Add New Dimension", "إضافة مقاس جديد");
  const unit = translation.productDimensionUnit;

  const hasRequiredMeasurements =
    height !== "" && (mode === "rectangular" ? length !== "" && depth !== "" : diameter !== "");

  function hasEditChanges() {
    if (!dimensionToUpdate) return false;
    const dto = buildDto();
    return (
      dto.length !== (dimensionToUpdate.length ?? null) ||
      dto.depth !== (dimensionToUpdate.depth ?? null) ||
      dto.diameter !== (dimensionToUpdate.diameter ?? null) ||
      dto.height !== Number(dimensionToUpdate.height) ||
      dto.notes !== initialEditNotes ||
      isStandard !== initialEditIsStandard
    );
  }

  const isReadyToSubmit = isEditMode ? hasRequiredMeasurements && hasEditChanges() : hasRequiredMeasurements;

  return (
    <Modal opened={opened} onClose={handleClose} title={title} size="lg">
      {confirming && (
        <div className="flex flex-col gap-3">
          <Alert color="ochre" radius="md" icon={<AlertTriangle size={15} />}>
            {translate(
              "This dimension has a BOM. Changing it affects the BOM and every document that uses this dimension. Review the BOM after saving.",
              "لهذا المقاس قائمة مواد. تعديله يؤثر على قائمة المواد وعلى كل مستند يستخدم هذا المقاس. راجع قائمة المواد بعد الحفظ.",
            )}
          </Alert>

          <Checkbox
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.currentTarget.checked)}
            label={translate(
              "I understand and want to update this dimension.",
              "أفهم ذلك وأريد تحديث هذا المقاس.",
            )}
          />

          <div className="flex gap-2">
            <Button
              variant="light"
              color="dark"
              radius="md"
              onClick={() => {
                setConfirming(false);
                setAcknowledged(false);
              }}
              disabled={updateMutation.isPending}
              fullWidth
            >
              {translate("Back", "رجوع")}
            </Button>
            <Button
              radius="md"
              loading={updateMutation.isPending}
              disabled={!acknowledged}
              onClick={() => updateMutation.mutate()}
              fullWidth
            >
              {translate("Confirm update", "تأكيد التحديث")}
            </Button>
          </div>

          {error && <ErrorAlert error={error} />}
        </div>
      )}

      <form onSubmit={handleSubmit} className={confirming ? "hidden" : "flex flex-col gap-3"}>
        {hasBom && (
          <Alert color="ochre" radius="md" icon={<AlertTriangle size={15} />}>
            {translate(
              "This dimension has a BOM. Updating it affects the BOM and documents that use it, and you will be asked to confirm.",
              "لهذا المقاس قائمة مواد. تحديثه يؤثر على قائمة المواد والمستندات التي تستخدمه، وسيُطلب منك التأكيد.",
            )}
          </Alert>
        )}

        <SegmentedControl
          value={mode}
          onChange={(value) => setMode(value as DimensionMode)}
          data={[
            { value: "rectangular", label: translate("Length & Depth", "الطول والعمق") },
            { value: "cylindrical", label: translate("Diameter", "القطر") },
          ]}
          fullWidth
          radius="md"
        />

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {mode === "rectangular" ? (
            <>
              <NumberInput
                value={length}
                onChange={setLength}
                label={`${translate("Length", "الطول")} (${unit})`}
                placeholder={translate("Enter length", "أدخل الطول")}
                min={0}
                allowNegative={false}
                decimalScale={6}
                required
                radius="md"
              />

              <NumberInput
                value={depth}
                onChange={setDepth}
                label={`${translate("Depth", "العمق")} (${unit})`}
                placeholder={translate("Enter depth", "أدخل العمق")}
                min={0}
                allowNegative={false}
                decimalScale={6}
                required
                radius="md"
              />
            </>
          ) : (
            <NumberInput
              value={diameter}
              onChange={setDiameter}
              label={`${translate("Diameter", "القطر")} (${unit})`}
              placeholder={translate("Enter diameter", "أدخل القطر")}
              min={0}
              allowNegative={false}
              decimalScale={6}
              required
              radius="md"
            />
          )}

          <NumberInput
            value={height}
            onChange={setHeight}
            label={`${translate("Height", "الارتفاع")} (${unit})`}
            placeholder={translate("Enter height", "أدخل الارتفاع")}
            min={0}
            allowNegative={false}
            decimalScale={6}
            required
            radius="md"
          />
        </div>

        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
          label={translate("Notes", "الملاحظات")}
          placeholder={translate("Enter notes", "أدخل الملاحظات")}
          radius="md"
          minRows={2}
          autosize
        />

        <Checkbox
          checked={isStandard}
          onChange={(e) => setIsStandard(e.currentTarget.checked)}
          label={translate("Standard dimension", "مقاس نمطي")}
        />

        <div className="flex gap-2">
          <Button onClick={handleClose} variant="light" color="dark" radius="md" fullWidth>
            {translation.cancel}
          </Button>
          <Button type="submit" loading={activeMutation.isPending} disabled={!isReadyToSubmit} radius="md" fullWidth>
            {isEditMode ? translate("Save Changes", "حفظ التغييرات") : title}
          </Button>
        </div>

        {error && <ErrorAlert error={error} />}
      </form>
    </Modal>
  );
}
