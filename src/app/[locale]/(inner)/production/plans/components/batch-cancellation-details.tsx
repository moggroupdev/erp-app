"use client";

import { Alert } from "@mantine/core";
import { Ban } from "lucide-react";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/hooks";

type BatchCancellation = {
  cancelledAt: string;
  cancellationReason: string | null;
  cancelledByUser: { id: string; name: string } | null;
};

function cancellationMessage(
  cancellation: BatchCancellation,
  locale: Locale,
  translate: (en: string, ar: string) => string,
) {
  const date = formatDateAndTime(cancellation.cancelledAt, locale);
  const person = cancellation.cancelledByUser?.name ?? "-";
  const reason = cancellation.cancellationReason?.trim();

  if (reason) {
    return translate(
      `This batch was cancelled on ${date} by ${person}. Reason: ${reason}`,
      `تم إلغاء هذه الدفعة في ${date} عن طريق ${person} والسبب: ${reason}`,
    );
  }

  return translate(`This batch was cancelled on ${date} by ${person}.`, `تم إلغاء هذه الدفعة في ${date} عن طريق ${person}.`);
}

export default function BatchCancellationDetails({
  cancellation,
  compact = false,
}: {
  cancellation: BatchCancellation;
  compact?: boolean;
}) {
  const { locale, translate } = useI18n();
  const message = cancellationMessage(cancellation, locale, translate);

  if (compact) {
    return (
      <span className="block max-w-64 text-start text-xs leading-snug whitespace-pre-wrap text-white">{message}</span>
    );
  }

  return (
    <Alert color="clay" variant="light" radius="md" icon={<Ban size={16} />}>
      <span className="whitespace-pre-wrap">{message}</span>
    </Alert>
  );
}
