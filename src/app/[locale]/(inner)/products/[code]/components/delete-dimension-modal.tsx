"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Alert, Button, Checkbox, Loader, TextInput } from "@mantine/core";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import productsApi from "@/lib/api/products";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { queryKeys } from "@/lib/api/query-keys";
import type { ProductDimension, ProductDimensionDeleteReferenceGroupKey } from "@/types/product";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";

type ConfirmStep = "review" | "usage" | "final";

function SummaryRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-gray-100 py-2 text-sm last:border-b-0">
      <span className="text-gray-500">{label}</span>
      <span className="text-end font-medium text-gray-900">{value}</span>
    </div>
  );
}

export default function DeleteDimensionModal({
  opened,
  close,
  productCode,
  dimension,
}: {
  opened: boolean;
  close: () => void;
  productCode: string;
  dimension: ProductDimension | null;
}) {
  const { locale, translate, translation } = useI18n();
  const queryClient = useQueryClient();
  const privateRequest = usePrivateRequest();

  const [step, setStep] = useState<ConfirmStep>("review");
  const [acknowledged, setAcknowledged] = useState(false);
  const [typedCode, setTypedCode] = useState("");

  const dimensionId = dimension?.id ?? "";
  const codeMatches = typedCode.trim() === productCode.trim();

  useEffect(() => {
    if (!opened) {
      setStep("review");
      setAcknowledged(false);
      setTypedCode("");
    }
  }, [opened]);

  const impactQuery = useQuery({
    queryKey: queryKeys.products.dimensionDeleteImpact(productCode, dimensionId),
    queryFn: ({ signal }) => productsApi.getDimensionDeleteImpact({ privateRequest, code: productCode, dimensionId, signal }),
    enabled: opened && !!dimension,
  });

  const impact = impactQuery.data;
  const impactLoading = impactQuery.isFetching && !impact;
  const impactError = impactQuery.error ? getErrorMessage(locale, impactQuery.error) : "";
  const canDelete = !!impact?.canDelete;

  const mutation = useMutation({
    mutationFn: async () => {
      await productsApi.deleteDimension({
        privateRequest,
        code: productCode,
        dimensionId,
        dto: { confirmationCode: typedCode.trim() },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(productCode) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.dimensions(productCode) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      toast.success(translate("Dimension deleted", "تم حذف المقاس"));
      close();
    },
  });

  const mutationError = mutation.error ? getErrorMessage(locale, mutation.error) : "";

  function handleClose() {
    if (mutation.isPending) return;
    close();
  }

  function getGroupLabel(key: ProductDimensionDeleteReferenceGroupKey) {
    switch (key) {
      case "bom_items":
        return translate("BOM items", "بنود قائمة المواد");
      case "inquiry_items":
        return translate("Inquiry lines", "بنود الاستفسارات");
      case "preview_items":
        return translate("Preview lines", "بنود المعاينات");
      case "offer_items":
        return translate("Offer lines", "بنود العروض");
      case "contract_items":
        return translate("Contract review lines", "بنود مراجعات العقود");
    }
  }

  const stepTitle =
    step === "review"
      ? translate("Review deletion", "مراجعة الحذف")
      : step === "usage"
        ? translate("Where this dimension is used", "أين يُستخدم هذا المقاس")
        : translate("Confirm deletion", "تأكيد الحذف");

  const stepIndex = step === "review" ? 1 : step === "usage" ? 2 : 3;

  return (
    <Modal opened={opened && !!dimension} onClose={handleClose} title={stepTitle} size="lg">
      {dimension && (
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
            {translate(`Step ${stepIndex} of 3`, `الخطوة ${stepIndex} من 3`)}
          </p>

          {step === "review" && (
            <>
              <div className="rounded-xl border border-gray-100 px-4 py-1">
                <SummaryRow
                  label={translate("Product code", "كود المنتج")}
                  value={<span className="font-mono">{productCode}</span>}
                />
                <SummaryRow
                  label={translate("Dimension", "المقاس")}
                  value={formatDimensionLabelText(dimension, translation.productDimensionUnit)}
                />
                <SummaryRow
                  label={translate("Standard", "نمطي")}
                  value={dimension.isStandard ? translate("Yes", "نعم") : translate("No", "لا")}
                />
                {dimension.notes && <SummaryRow label={translate("Notes", "الملاحظات")} value={dimension.notes} />}
              </div>

              <Checkbox
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.currentTarget.checked)}
                color="clay"
                label={translate(
                  "I understand this permanently deletes the dimension and cannot be undone from the app.",
                  "أفهم أن هذا سيحذف المقاس نهائيًا ولا يمكن التراجع عنه من التطبيق.",
                )}
              />

              <div className="flex gap-2">
                <Button variant="light" color="dark" radius="md" onClick={handleClose} fullWidth>
                  {translation.cancel}
                </Button>
                <Button color="clay" radius="md" disabled={!acknowledged} onClick={() => setStep("usage")} fullWidth>
                  {translate("Continue", "متابعة")}
                </Button>
              </div>
            </>
          )}

          {step === "usage" && (
            <>
              {impactLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
                  <Loader size="sm" color="haze" />
                  {translate("Loading usage details", "جاري تحميل تفاصيل الاستخدام")}
                </div>
              ) : impactError ? (
                <ErrorAlert error={impactError} />
              ) : impact && impact.canDelete ? (
                <Alert color="teal" radius="md" icon={<AlertCircle size={15} />}>
                  {translate(
                    "This dimension has no BOM items and is not used in any documents. It can be deleted.",
                    "هذا المقاس ليس له بنود قائمة مواد وغير مستخدم في أي مستندات. يمكن حذفه.",
                  )}
                </Alert>
              ) : (
                impact && (
                  <>
                    <Alert color="ochre" radius="md" icon={<AlertTriangle size={15} />}>
                      {impact.bomItemCount > 0
                        ? translate(
                            "This dimension cannot be deleted because it has BOM items. Remove its BOM first.",
                            "لا يمكن حذف هذا المقاس لأن له بنود قائمة مواد. احذف قائمة المواد أولاً.",
                          )
                        : translate(
                            "This dimension cannot be deleted because it is used in documents below.",
                            "لا يمكن حذف هذا المقاس لأنه مستخدم في المستندات أدناه.",
                          )}
                    </Alert>

                    <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-gray-100 px-4 py-3">
                      {impact.groups.map((group) => (
                        <p key={group.key} className="text-sm font-medium text-gray-900">
                          {getGroupLabel(group.key)}
                          <span className="ms-2 text-gray-500">({group.count})</span>
                        </p>
                      ))}
                    </div>
                  </>
                )
              )}

              <div className="flex gap-2">
                <Button variant="light" color="dark" radius="md" onClick={() => setStep("review")} fullWidth>
                  {translate("Back", "رجوع")}
                </Button>
                <Button
                  color="clay"
                  radius="md"
                  disabled={impactLoading || !!impactError || !canDelete}
                  onClick={() => setStep("final")}
                  fullWidth
                >
                  {translate("Continue", "متابعة")}
                </Button>
              </div>
            </>
          )}

          {step === "final" && (
            <>
              <Alert color="clay" radius="md" icon={<AlertTriangle size={15} />}>
                {translate(
                  "This will permanently delete the dimension.",
                  "سيؤدي هذا إلى حذف المقاس نهائيًا.",
                )}
              </Alert>

              <TextInput
                label={translate("Type the product code to confirm", "اكتب كود المنتج للتأكيد")}
                description={translate(
                  `Enter “${productCode}” exactly to continue.`,
                  `أدخل «${productCode}» كما هو للمتابعة.`,
                )}
                placeholder={productCode}
                value={typedCode}
                onChange={(e) => setTypedCode(e.currentTarget.value)}
                radius="md"
                autoComplete="off"
                data-autofocus
                error={
                  typedCode.length > 0 && !codeMatches
                    ? translate("Does not match the product code.", "لا يطابق كود المنتج.")
                    : undefined
                }
              />

              <div className="flex gap-2">
                <Button
                  variant="light"
                  color="dark"
                  radius="md"
                  onClick={() => setStep("usage")}
                  disabled={mutation.isPending}
                  fullWidth
                >
                  {translate("Back", "رجوع")}
                </Button>
                <Button
                  color="clay"
                  radius="md"
                  loading={mutation.isPending}
                  disabled={!codeMatches || !canDelete}
                  onClick={() => mutation.mutate()}
                  fullWidth
                >
                  {translate("Delete dimension", "حذف المقاس")}
                </Button>
              </div>

              {mutationError && <ErrorAlert error={mutationError} />}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
