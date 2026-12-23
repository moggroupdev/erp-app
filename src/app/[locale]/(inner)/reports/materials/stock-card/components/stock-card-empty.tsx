"use client";

import { ScrollText } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";

export default function StockCardEmpty() {
  const { translate } = useI18n();

  return (
    <section className="rounded-3xl bg-white px-6 py-10 sm:px-8">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
          <ScrollText size={20} />
        </span>
        <h2 className="mt-4 text-lg font-semibold tracking-tight text-gray-800">
          {translate("No material selected yet", "لم يتم اختيار مادة بعد")}
        </h2>
        <p className="mt-2 text-xs leading-[1.75] text-gray-500">
          {translate(
            "Pick a material in the field above to see its opening balance, inventory movements, and running balance.",
            "اختر مادة من الحقل أعلاه لعرض رصيدها الافتتاحي وحركات مخزونها والرصيد التراكمي.",
          )}
        </p>
      </div>
    </section>
  );
}
