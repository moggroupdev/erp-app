"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, TextInput } from "@mantine/core";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import productsApi from "@/lib/api/products";
import { queryKeys } from "@/lib/api/query-keys";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH } from "@/lib/constants/product-dimension-drawings";
import type { ProductDimensionDrawing } from "@/types/product";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";

type Props = {
  drawing: ProductDimensionDrawing | null;
  onClose: () => void;
  productCode: string;
  dimensionId: string;
};

export default function RenameDrawingModal({ drawing, onClose, productCode, dimensionId }: Props) {
  const { translate } = useI18n();

  return (
    <Modal opened={!!drawing} onClose={onClose} title={translate("Edit drawing title", "تعديل عنوان الرسم")}>
      {/* Keyed by drawing so the form state resets for each drawing. */}
      {drawing && (
        <RenameForm key={drawing.id} drawing={drawing} onClose={onClose} productCode={productCode} dimensionId={dimensionId} />
      )}
    </Modal>
  );
}

function RenameForm({
  drawing,
  onClose,
  productCode,
  dimensionId,
}: {
  drawing: ProductDimensionDrawing;
  onClose: () => void;
  productCode: string;
  dimensionId: string;
}) {
  const { locale, translate, translation } = useI18n();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(drawing.title);

  const mutation = useMutation({
    mutationFn: () =>
      productsApi.updateDimensionDrawingTitle({
        privateRequest,
        code: productCode,
        dimensionId,
        drawingId: drawing.id,
        title: title.trim(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.dimensionDrawings(productCode, dimensionId) });
      onClose();
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || title.trim() === drawing.title) return onClose();
    mutation.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextInput
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        label={translate("Title", "العنوان")}
        placeholder={translate("Enter drawing title", "أدخل عنوان الرسم")}
        maxLength={PRODUCT_DIMENSION_DRAWING_TITLE_MAX_LENGTH}
        required
        data-autofocus
      />
      <div className="flex gap-2">
        <Button variant="light" color="dark" radius="md" onClick={onClose} fullWidth>
          {translation.cancel}
        </Button>
        <Button type="submit" color="haze" radius="md" loading={mutation.isPending} disabled={!title.trim()} fullWidth>
          {translate("Save", "حفظ")}
        </Button>
      </div>
      {mutation.error && <ErrorAlert error={getErrorMessage(locale, mutation.error)} />}
    </form>
  );
}
