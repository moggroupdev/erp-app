"use client";

import { Alert } from "@mantine/core";
import { Info, TriangleAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";

export default function LedgerSourceNote({
  missingConversionMessage,
  includeLegacyIssuePermits = false,
}: {
  missingConversionMessage?: string | null;
  includeLegacyIssuePermits?: boolean;
}) {
  const { translate } = useI18n();

  return (
    <div className="flex flex-col gap-3">
      <Alert color="haze" variant="light" radius="lg" icon={<Info size={18} />}>
        {includeLegacyIssuePermits
          ? translate(
              "Quantities are calculated from each material's opening stock plus its inventory transactions and its non-cancelled legacy issue permits, which are counted as issues.",
              "تُحتسب الكميات من الرصيد الافتتاحي لكل مادة مضافاً إليه حركات المخزون الخاصة بها وأذونات الصرف المرحلية غير الملغاة، والتي تُحتسب كمنصرف.",
            )
          : translate(
              "Quantities are calculated from each material's opening stock plus its inventory transactions only.",
              "تُحتسب الكميات من الرصيد الافتتاحي لكل مادة مضافاً إليه حركات المخزون الخاصة بها فقط.",
            )}
      </Alert>
      {missingConversionMessage ? (
        <Alert color="ochre" variant="light" radius="lg" icon={<TriangleAlert size={18} />}>
          {missingConversionMessage}
        </Alert>
      ) : null}
    </div>
  );
}
