"use client";

import { useI18n } from "@/lib/i18n/hooks";
import SelectProduct from "@/components/global/selections/remote-based/select-product";

export default function ProductPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (productCode: string | null) => void;
}) {
  const { translate } = useI18n();

  function setValue(next: React.SetStateAction<string | null>) {
    onChange(typeof next === "function" ? next(value) : next);
  }

  return (
    <section className="rounded-3xl bg-white px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0 sm:max-w-xs">
          <label htmlFor="product-history-product" className="text-sm font-semibold text-gray-800">
            {translate("Product", "المنتج")}
          </label>
          <p className="mt-1 text-xs leading-[1.75] text-gray-500">
            {translate("Required filter for this report", "فلتر مطلوب لهذا التقرير")}
          </p>
        </div>

        <div className="w-full sm:max-w-md">
          <SelectProduct
            id="product-history-product"
            value={value}
            setValue={setValue}
            placeholder={translate("Search or select a product...", "ابحث أو اختر منتجاً...")}
            nothingFoundMessage={translate("No products found", "لا توجد منتجات")}
            clearable
            searchable
            withBrowseModal
          />
        </div>
      </div>
    </section>
  );
}
