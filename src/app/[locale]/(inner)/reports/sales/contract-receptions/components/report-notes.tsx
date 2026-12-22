"use client";

import { useI18n } from "@/lib/i18n/hooks";

const NOTES = [
  {
    en: "Each row is one contract review dated in the selected date range, including cancelled reviews.",
    ar: "كل صف يمثل مراجعة عقد بتاريخ مراجعة يقع خلال الفترة المحددة، بما فيها المراجعات الملغاة.",
  },
  {
    en: "Rows follow the selected sort. The default order is review number, low to high.",
    ar: "تُرتَّب الصفوف حسب خيار الترتيب المحدد. الترتيب الافتراضي هو رقم المراجعة من الأصغر للأكبر.",
  },
  {
    en: "Category columns appear only for categories that have ordered quantity in the listed reviews.",
    ar: "أعمدة الفئات تظهر فقط للفئات التي لها كمية مطلوبة في المراجعات المعروضة.",
  },
  {
    en: "Category cells show ordered quantity. Received quantity is shown in the received columns of each group and in grand received.",
    ar: "خلية الفئة تعرض الكمية المطلوبة. الكمية المستلمة تظهر في أعمدة المستلم لكل مجموعة وفي اجمالي المستلم.",
  },
  {
    en: "Ordered quantity is the contract line quantity. Received quantity is net of customer returns, so a returned unit or quantity is no longer counted as received.",
    ar: "الكمية المطلوبة هي كمية بنود المراجعة. الكمية المستلمة صافية بعد ارتجاعات العميل، فلا تُحسب الوحدة أو الكمية المرتجعة ضمن المستلم.",
  },
  {
    en: "If a cell mixes units, quantities are listed separately for each unit.",
    ar: "إذا اختلفت الوحدات داخل الخلية تُعرض الكميات لكل وحدة على حدة.",
  },
  {
    en: "Cancelled reviews stay visible with a light red background and lighter text. Their quantities are excluded from the totals row.",
    ar: "المراجعات الملغاة تبقى ظاهرة بخلفية حمراء فاتحة وخط أفتح، ولا تدخل كمياتها في صف الاجمالي.",
  },
  {
    en: "Reviews whose ordered quantities have all been received by the customer use a light green background.",
    ar: "المراجعات التي استلم العميل كامل كمياتها المطلوبة تظهر بخلفية خضراء فاتحة.",
  },
  {
    en: "Lines cancelled before the review itself was cancelled are left out of that cancelled review.",
    ar: "البنود التي أُلغيت قبل إلغاء المراجعة نفسها لا تدخل في كميات تلك المراجعة الملغاة.",
  },
  {
    en: "Grand total and grand received add count quantities only.",
    ar: "الاجمالي الكلي واجمالي المستلم يجمعان كميات العدد فقط.",
  },
] as const;

export default function ReportNotes() {
  const { translate } = useI18n();

  return (
    <section className="rounded-3xl bg-white px-5 py-4 sm:px-6">
      <h2 className="text-sm font-semibold text-gray-800">{translate("Report notes", "ملاحظات التقرير")}</h2>
      <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-gray-600">
        {NOTES.map((note) => (
          <li key={note.en}>{translate(note.en, note.ar)}</li>
        ))}
      </ul>
    </section>
  );
}
