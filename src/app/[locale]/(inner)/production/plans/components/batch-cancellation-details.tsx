"use client";

import { Ban } from "lucide-react";
import { CreatorLink } from "@/components/ui/entity-details";
import { formatDateAndTime } from "@/lib/helpers/date-formaters";
import { useI18n } from "@/lib/i18n/hooks";

type BatchCancellation = {
  cancelledAt: string;
  cancellationReason: string | null;
  cancelledByUser: { id: string; name: string } | null;
};

export default function BatchCancellationDetails({
  cancellation,
  compact = false,
}: {
  cancellation: BatchCancellation;
  compact?: boolean;
}) {
  const { locale, translate } = useI18n();

  if (compact) {
    return (
      <div className="flex max-w-72 flex-col gap-1 text-start text-xs">
        <p>
          <span className="text-gray-300">{translate("Cancelled at", "تاريخ الإلغاء")}</span>{" "}
          {formatDateAndTime(cancellation.cancelledAt, locale)}
        </p>
        <p>
          <span className="text-gray-300">{translate("Cancelled by", "ألغاه")}</span>{" "}
          {cancellation.cancelledByUser?.name ?? "-"}
        </p>
        {cancellation.cancellationReason ? <p className="whitespace-pre-wrap">{cancellation.cancellationReason}</p> : null}
      </div>
    );
  }

  return (
    <article className="border-clay-100 bg-clay-50 overflow-hidden rounded-xl border">
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-center gap-2">
          <span className="ring-clay-100 text-clay-600 flex size-7 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-inset">
            <Ban size={14} strokeWidth={1.75} />
          </span>
          <span className="text-clay-700 text-sm font-semibold">{translate("Cancellation", "الإلغاء")}</span>
        </div>
        <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:gap-x-6">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-sm">
            <span className="text-clay-700 text-xs font-medium">{translate("Cancelled at", "تاريخ الإلغاء")}</span>
            <span className="text-clay-700 font-medium tabular-nums">
              {formatDateAndTime(cancellation.cancelledAt, locale)}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-sm">
            <span className="text-clay-700 text-xs font-medium">{translate("Cancelled by", "ألغاه")}</span>
            <CreatorLink creator={cancellation.cancelledByUser} />
          </div>
        </div>
        {cancellation.cancellationReason ? (
          <p className="ring-clay-100 rounded-lg bg-white px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap text-gray-800 ring-1 ring-inset">
            {cancellation.cancellationReason}
          </p>
        ) : null}
      </div>
    </article>
  );
}
