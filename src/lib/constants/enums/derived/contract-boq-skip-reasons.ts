import type { Locale, LocalizedEntity } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";

export const CONTRACT_BOQ_SKIP_REASON_VALUES = ["empty_bom"] as const;

export type ContractBoqSkipReason = (typeof CONTRACT_BOQ_SKIP_REASON_VALUES)[number];

export const CONTRACT_BOQ_SKIP_REASONS = Object.fromEntries(
  CONTRACT_BOQ_SKIP_REASON_VALUES.map((reason) => [reason.toUpperCase(), reason]),
) as {
  [K in Uppercase<ContractBoqSkipReason>]: Lowercase<K>;
};

// ================ Labels ================

export const CONTRACT_BOQ_SKIP_REASON_LABELS: LocalizedEntity<ContractBoqSkipReason> = {
  empty_bom: {
    value: "empty_bom",
    label: {
      en: "The BOM has no active materials",
      ar: "لا تحتوي قائمة المواد على مواد مستخدمة",
    },
  },
};

// ================ Helpers ================

export function getContractBoqSkipReasonLabel(reason: ContractBoqSkipReason, locale: Locale) {
  if (!CONTRACT_BOQ_SKIP_REASON_LABELS[reason]) {
    console.warn(`ContractBoqSkipReason \`${reason}\` does not exist in predefined labels.`);
    return reason;
  }
  const { label } = CONTRACT_BOQ_SKIP_REASON_LABELS[reason];
  return translate(locale, label.en, label.ar);
}
