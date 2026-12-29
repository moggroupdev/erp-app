"use client";

import { ClipboardList } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";

export default function BomFollowUpEmpty() {
  const { translate } = useI18n();

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-white px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
        <ClipboardList size={22} />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-gray-800">
          {translate("No dimensions match these filters", "لا توجد مقاسات مطابقة لهذه التصفية")}
        </p>
        <p className="text-xs leading-[1.75] text-gray-500">
          {translate(
            "Try clearing a filter or searching for another product.",
            "جرّب إزالة أحد عوامل التصفية أو البحث عن منتج آخر.",
          )}
        </p>
      </div>
    </div>
  );
}
