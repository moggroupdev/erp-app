"use client";

import { Alert, Button } from "@mantine/core";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";

type ZeroPriceQuickFixResult = {
  updatedCount: number;
};

type ZeroPriceAlertProps = {
  zeroMaterialCount: number;
  zeroManufacturingCount: number;
  result: ZeroPriceQuickFixResult | null;
  showQuickFixButton: boolean;
  onQuickFix: () => void;
  onDismiss: () => void;
};

export default function ZeroPriceAlert({
  zeroMaterialCount,
  zeroManufacturingCount,
  result,
  showQuickFixButton,
  onQuickFix,
  onDismiss,
}: ZeroPriceAlertProps) {
  const { translate } = useI18n();
  const liveZeroCount = zeroMaterialCount + zeroManufacturingCount;

  if (liveZeroCount > 0) {
    return (
      <Alert
        color="ochre"
        variant="light"
        radius="lg"
        icon={<TriangleAlert size={18} />}
        withCloseButton
        onClose={onDismiss}
        closeButtonLabel={translate("Close", "إغلاق")}
        title={translate("Zero prices on this BOM", "أسعار صفرية في قائمة المواد")}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-sm leading-[1.75]">
              {getWarningBody({ zeroMaterialCount, zeroManufacturingCount, translate })}
            </p>
            <p className="text-xs leading-[1.7] opacity-80">
              {translate(
                "This quick update only changes costing sources in this view. Items with no price in any source still need a price set on the material.",
                "هذا التحديث السريع يغيّر مصادر التكلفة في هذا العرض فقط. البنود التي ليس لها سعر في أي مصدر تحتاج إلى تعيين سعر على المادة.",
              )}
            </p>
            {result && result.updatedCount > 0 ? (
              <p className="text-xs leading-[1.7] font-medium">
                {translate(
                  `Last update fixed ${result.updatedCount} items; ${liveZeroCount} still have no price in any source.`,
                  `أصلح آخر تحديث ${result.updatedCount} بنداً؛ لا يزال ${liveZeroCount} بلا سعر في أي مصدر.`,
                )}
              </p>
            ) : null}
          </div>
          {showQuickFixButton ? (
            <Button size="compact-sm" variant="light" color="ochre" radius="md" onClick={onQuickFix}>
              {translate("Update zero prices", "تحديث الأسعار الصفرية")}
            </Button>
          ) : null}
        </div>
      </Alert>
    );
  }

  if (result) {
    return (
      <Alert
        color="teal"
        variant="light"
        radius="lg"
        icon={<CircleCheck size={18} />}
        withCloseButton
        onClose={onDismiss}
        closeButtonLabel={translate("Close", "إغلاق")}
        title={translate("Zero prices updated", "تم تحديث الأسعار الصفرية")}
      >
        <p className="text-sm leading-[1.75]">
          {translate(
            `Updated ${result.updatedCount} items. All unit prices and manufacturing costs are now non-zero.`,
            `تم تحديث ${result.updatedCount} بند. كل أسعار الوحدات وتكاليف التصنيع لم تعد صفرية.`,
          )}
        </p>
      </Alert>
    );
  }

  return null;
}

function getWarningBody({
  zeroMaterialCount,
  zeroManufacturingCount,
  translate,
}: {
  zeroMaterialCount: number;
  zeroManufacturingCount: number;
  translate: (en: string, ar: string) => string;
}): string {
  const understated = translate(
    "Totals and the estimated product price are understated.",
    "الإجماليات والسعر التقديري للمنتج أقل من الواقع.",
  );

  if (zeroMaterialCount > 0 && zeroManufacturingCount > 0) {
    return `${translate(
      `${zeroMaterialCount} BOM items have a zero unit price, and ${zeroManufacturingCount} manufactured items have a zero manufacturing cost.`,
      `${zeroMaterialCount} بند في قائمة المواد سعر وحدته صفر، و${zeroManufacturingCount} بند مصنّع تكلفة تصنيعه صفر.`,
    )} ${understated}`;
  }

  if (zeroManufacturingCount > 0) {
    return `${translate(
      zeroManufacturingCount === 1
        ? "1 manufactured item has a zero manufacturing cost."
        : `${zeroManufacturingCount} manufactured items have a zero manufacturing cost.`,
      zeroManufacturingCount === 1
        ? "بند مصنّع واحد تكلفة تصنيعه صفر."
        : `${zeroManufacturingCount} بنود مصنّعة تكلفة تصنيعها صفر.`,
    )} ${understated}`;
  }

  return `${translate(
    zeroMaterialCount === 1 ? "1 BOM item has a zero unit price." : `${zeroMaterialCount} BOM items have a zero unit price.`,
    zeroMaterialCount === 1
      ? "بند واحد في قائمة المواد سعر وحدته صفر."
      : `${zeroMaterialCount} بنود في قائمة المواد سعر وحدتها صفر.`,
  )} ${understated}`;
}
