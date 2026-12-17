"use client";

import { useI18n } from "@/lib/i18n/hooks";
import SelectCustomer from "@/components/global/selections/remote-based/select-customer";

export default function CustomerPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (customerId: string | null) => void;
}) {
  const { translate } = useI18n();

  function setValue(next: React.SetStateAction<string | null>) {
    onChange(typeof next === "function" ? next(value) : next);
  }

  return (
    <section className="rounded-3xl bg-white px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0 sm:max-w-xs">
          <label htmlFor="customer-sales-customer" className="text-sm font-semibold text-gray-800">
            {translate("Customer", "العميل")}
          </label>
          <p className="mt-1 text-xs leading-[1.75] text-gray-500">
            {translate("Required filter for this report", "فلتر مطلوب لهذا التقرير")}
          </p>
        </div>

        <div className="w-full sm:max-w-md">
          <SelectCustomer
            id="customer-sales-customer"
            value={value}
            setValue={setValue}
            placeholder={translate("Search or select a customer...", "ابحث أو اختر عميلاً...")}
            clearable
            searchable
          />
        </div>
      </div>
    </section>
  );
}
