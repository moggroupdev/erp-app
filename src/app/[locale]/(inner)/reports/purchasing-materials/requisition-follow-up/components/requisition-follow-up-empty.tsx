"use client";

import { ArrowUp, ClipboardList, Package, ShoppingCart, Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";

export default function RequisitionFollowUpEmpty() {
  const { translate } = useI18n();

  const hints = [
    {
      icon: ClipboardList,
      label: translate("Approved requisition lines", "بنود طلبات الشراء المعتمدة"),
      detail: translate(
        "All fully approved lines for the selected requesting party",
        "جميع البنود المعتمدة بالكامل لجهة الطلب المحددة",
      ),
    },
    {
      icon: Package,
      label: translate("Requested quantity", "الكمية المطلوبة"),
      detail: translate("Quantity requested on each requisition line", "الكمية المطلوبة على كل بند في طلب الشراء"),
    },
    {
      icon: ShoppingCart,
      label: translate("Ordered", "تم الطلب"),
      detail: translate(
        "Quantity already allocated to material purchase orders",
        "الكمية المخصصة بالفعل على أوامر توريد الخامات",
      ),
    },
    {
      icon: Truck,
      label: translate("Received", "تم الاستلام"),
      detail: translate(
        "Accepted goods-receipt quantity prorated to each requisition line",
        "كمية الاستلام المقبولة موزّعة تناسبياً على كل بند طلب شراء",
      ),
    },
  ];

  return (
    <section className="overflow-hidden rounded-3xl bg-white">
      <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col justify-center border-b border-dashed border-gray-200 px-6 py-8 sm:px-8 lg:border-e lg:border-b-0">
          <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-medium tracking-wide text-gray-600 uppercase">
            <ArrowUp size={12} className="opacity-70" />
            {translate("Selection required", "مطلوب اختيار")}
          </div>

          <h2 className="text-lg font-semibold tracking-tight text-gray-800 sm:text-xl">
            {translate("No requesting party selected yet", "لم يتم اختيار جهة الطلب بعد")}
          </h2>
          <p className="mt-2 text-xs leading-[1.75] text-gray-500">
            {translate(
              "Pick stock or a production department above. The report will load approved purchase requisition lines for that requesting party.",
              "اختر المخزون أو قسم إنتاج من الحقل أعلاه. سيُحمَّل التقرير ببنود طلبات الشراء المعتمدة لهذه الجهة.",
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

        <div className="bg-gray-50/70 px-6 py-8 sm:px-8">
          <p className="mb-4 text-[11px] font-semibold tracking-wide text-gray-400 uppercase">
            {translate("What you will see", "ما ستراه")}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl border border-gray-200/80 bg-white p-3">
                <div className="h-2 w-8 rounded bg-gray-200" />
                <div className="mt-3 h-5 w-12 rounded bg-gray-100" />
              </div>
            ))}
          </div>

          <div className="mt-2 space-y-2">
            {[88, 64, 48].map((width) => (
              <div key={width} className="rounded-2xl border border-gray-200/80 bg-white p-3">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-gray-200" />
                  <div className="h-2 rounded bg-gray-100" style={{ width: `${width}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2 rounded-2xl border border-gray-200/80 bg-white p-3">
            <div className="space-y-2">
              {[72, 54, 40].map((width) => (
                <div key={width} className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-gray-200" />
                  <div className="h-2 rounded bg-gray-100" style={{ width: `${width}%` }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
