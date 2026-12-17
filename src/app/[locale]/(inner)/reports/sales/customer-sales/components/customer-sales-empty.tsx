"use client";

import { ArrowUp, ClipboardList, Package, TrendingUp } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";

export default function CustomerSalesEmpty() {
  const { translate } = useI18n();

  const hints = [
    {
      icon: ClipboardList,
      label: translate("Contract reviews", "مراجعات العقود"),
      detail: translate(
        "Every contract review for the customer with status, origin, and amount",
        "كل مراجعات العقود للعميل مع الحالة والأصل والمبلغ",
      ),
    },
    {
      icon: TrendingUp,
      label: translate("Totals and trend", "الإجماليات والاتجاه"),
      detail: translate(
        "Status split, money totals, and monthly trend",
        "توزيع الحالات وإجماليات المبالغ والاتجاه الشهري",
      ),
    },
    {
      icon: Package,
      label: translate("Items bought", "الأصناف المشتراة"),
      detail: translate(
        "MOG products, supplied products, and materials with quantities and amounts",
        "منتجات موج والمنتجات الموردة والمواد مع الكميات والمبالغ",
      ),
    },
  ];

  return (
    <section className="overflow-hidden rounded-3xl bg-white">
      <div className="px-6 py-8 sm:px-8">
        <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-medium tracking-wide text-gray-600 uppercase">
          <ArrowUp size={12} className="opacity-70" />
          {translate("Selection required", "مطلوب اختيار")}
        </div>

        <h2 className="text-lg font-semibold tracking-tight text-gray-800 sm:text-xl">
          {translate("No customer selected yet", "لم يتم اختيار عميل بعد")}
        </h2>
        <p className="mt-2 text-xs leading-[1.75] text-gray-500">
          {translate(
            "Pick a customer in the field above. The report will load their sales across contract reviews.",
            "اختر عميلاً من الحقل أعلاه. سيُحمَّل تقرير مبيعاته عبر مراجعات العقود.",
          )}
        </p>

        <ul className="mt-8 space-y-6">
          {hints.map(({ icon: Icon, label, detail }) => (
            <li key={label} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                <Icon size={15} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-gray-800">{label}</span>
                <span className="mt-0.5 block text-xs leading-[1.75] text-gray-500">{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
