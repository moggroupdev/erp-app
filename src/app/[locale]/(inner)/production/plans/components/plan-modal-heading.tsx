"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/hooks";

export default function PlanModalHeading({
  title,
  reviewNumber,
  customerName,
  categoryTitle,
  action,
}: {
  title: string;
  reviewNumber?: string | null;
  customerName?: string | null;
  categoryTitle?: string | null;
  action?: ReactNode;
}) {
  const { translate } = useI18n();
  const hasIdentity = !!reviewNumber && !!customerName;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base leading-relaxed font-semibold text-gray-800 sm:text-lg sm:leading-snug">{title}</h3>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {hasIdentity ? (
        <div className="rounded-lg bg-gray-50 px-4 py-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)]">
            <div className="min-w-0">
              <p className="text-xs leading-none text-gray-500">{translate("CR no.", "رقم المراجعة")}</p>
              <p className="mt-1 font-mono text-sm font-semibold tracking-tight text-gray-900">{reviewNumber}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs leading-none text-gray-500">{translate("Customer", "العميل")}</p>
              <p className="mt-1 truncate text-sm font-medium text-gray-900" title={customerName}>
                {customerName}
              </p>
            </div>
          </div>
          {categoryTitle ? (
            <p className="mt-2 border-t border-gray-200 pt-3 text-xs">
              <span className="text-gray-500">{translate("Category", "الفئة")}</span>{" "}
              <span className="bg-plum-50 text-plum-700 ms-1 inline-flex max-w-full truncate rounded-md px-1.5 py-0.5 font-medium">
                {categoryTitle}
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
