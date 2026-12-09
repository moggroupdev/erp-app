"use client";

import { useMemo } from "react";
import { Select, Table } from "@mantine/core";
import { FolderTree } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import ProtectedLink from "@/components/ui/protected-link";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesItemSalesByMainCategory, SalesItemSalesBySubCategory } from "@/types/reports";
import ReportCard from "../../components/report-card";
import { buildItemSalesCategoryGroups, getItemSalesCategoriesSortLabel, type ItemSalesCategoriesSort } from "./sort";

const COL = {
  index: "w-[6%]",
  name: "w-[28%]",
  products: "w-[12%]",
  quantity: "w-[14%]",
  amount: "w-[16%]",
  percentCategory: "w-[12%]",
  percentTotal: "w-[12%]",
} as const;

export default function CategoriesTable({
  categories,
  subCategories,
  sort,
  onSortChange,
}: {
  categories: SalesItemSalesByMainCategory[];
  subCategories: SalesItemSalesBySubCategory[];
  sort: ItemSalesCategoriesSort;
  onSortChange: (sort: ItemSalesCategoriesSort) => void;
}) {
  const { translate, translation } = useI18n();

  const groups = useMemo(
    () => buildItemSalesCategoryGroups(categories, subCategories, sort),
    [categories, subCategories, sort],
  );

  const totalAmount = categories.reduce((sum, row) => sum + row.totalAmount, 0);
  const percentageFormatter = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function formatPercent(value: number, ofTotal: number) {
    return `${percentageFormatter.format(ofTotal === 0 ? 0 : (value / ofTotal) * 100)}%`;
  }

  return (
    <ReportCard
      title={translate("Sales by Category", "المبيعات حسب الفئة")}
      description={translate(
        "One table per main category. Rows are its subcategories; the total row is the category itself.",
        "جدول لكل فئة رئيسية. الصفوف هي فئاتها الفرعية، وصف الإجمالي يمثل الفئة نفسها.",
      )}
      icon={FolderTree}
      accent="teal"
      headerAction={
        <Select
          value={sort}
          onChange={(value) => {
            if (value) onSortChange(value as ItemSalesCategoriesSort);
          }}
          label={translate("Sort by", "ترتيب حسب")}
          data={(
            [
              "amount-desc",
              "amount-asc",
              "quantity-desc",
              "quantity-asc",
              "products-desc",
              "products-asc",
              "name-asc",
              "name-desc",
            ] as const
          ).map((value) => ({
            value,
            label: getItemSalesCategoriesSortLabel(value, translate),
          }))}
          allowDeselect={false}
          radius="md"
          w={240}
        />
      }
    >
      {groups.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map(({ main, subs }) => (
            <section key={main.mainCategoryId} className="flex flex-col gap-2">
              <h4 className="text-sm font-semibold text-gray-800">
                <ProtectedLink
                  permission={PERMISSIONS.READ_PRODUCTS}
                  href={`/products?page=1&mainCategoryId=${encodeURIComponent(main.mainCategoryId)}`}
                  className="text-gray-800 hover:underline"
                  title={main.mainCategoryTitle}
                >
                  {main.mainCategoryTitle}
                </ProtectedLink>
              </h4>

              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <Table className="w-full table-fixed text-nowrap" verticalSpacing="sm" highlightOnHover>
                  <Table.Thead className="bg-gray-50">
                    <Table.Tr>
                      <Table.Th className={`${COL.index} text-gray-600`}>#</Table.Th>
                      <Table.Th className={`${COL.name} text-gray-600`}>
                        {translate("Subcategory", "الفئة الفرعية")}
                      </Table.Th>
                      <Table.Th className={`${COL.products} text-gray-600`}>{translate("Products", "المنتجات")}</Table.Th>
                      <Table.Th className={`${COL.quantity} text-gray-600`}>{translate("Quantity", "الكمية")}</Table.Th>
                      <Table.Th className={`${COL.amount} text-gray-600`}>
                        {translate(`Amount (${translation.currency})`, `المبلغ (${translation.currency})`)}
                      </Table.Th>
                      <Table.Th className={`${COL.percentCategory} text-gray-600`}>
                        {translate("% of category", "النسبة من الفئة")}
                      </Table.Th>
                      <Table.Th className={`${COL.percentTotal} text-gray-600`}>
                        {translate("% of total", "النسبة من الإجمالي")}
                      </Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {subs.length === 0 ? (
                      <Table.Tr>
                        <Table.Td colSpan={7} className="py-6 text-center text-sm text-gray-500">
                          {translate("No subcategories", "لا توجد فئات فرعية")}
                        </Table.Td>
                      </Table.Tr>
                    ) : (
                      subs.map((sub, index) => (
                        <Table.Tr key={sub.subCategoryId} className="text-gray-700">
                          <Table.Td className={`${COL.index} font-medium text-gray-400`}>{index + 1}</Table.Td>
                          <Table.Td className={`${COL.name} truncate font-medium`} title={sub.subCategoryTitle}>
                            <ProtectedLink
                              permission={PERMISSIONS.READ_PRODUCTS}
                              href={`/products?page=1&mainCategoryId=${encodeURIComponent(sub.mainCategoryId)}&subCategoryId=${encodeURIComponent(sub.subCategoryId)}`}
                              className="text-gray-800 hover:underline"
                              title={sub.subCategoryTitle}
                            >
                              {sub.subCategoryTitle}
                            </ProtectedLink>
                          </Table.Td>
                          <Table.Td className={`${COL.products} font-medium`}>{sub.productCount}</Table.Td>
                          <Table.Td className={`${COL.quantity} font-semibold text-gray-900`}>
                            {formatQuantity(sub.totalQuantity)}
                          </Table.Td>
                          <Table.Td className={`${COL.amount} font-semibold text-gray-900`}>
                            {formatMoney(sub.totalAmount)}
                          </Table.Td>
                          <Table.Td className={`${COL.percentCategory} font-medium`}>
                            {formatPercent(sub.totalAmount, main.totalAmount)}
                          </Table.Td>
                          <Table.Td className={`${COL.percentTotal} font-medium`}>
                            {formatPercent(sub.totalAmount, totalAmount)}
                          </Table.Td>
                        </Table.Tr>
                      ))
                    )}
                  </Table.Tbody>
                  <Table.Tfoot className="bg-gray-50">
                    <Table.Tr className="h-10 border-t border-b-0! border-gray-200 text-gray-700">
                      <Table.Th className={COL.index} />
                      <Table.Th className={COL.name}>
                        {translate("Total", "الإجمالي")}
                        <span className="ms-1 font-normal text-gray-500">({main.mainCategoryTitle})</span>
                      </Table.Th>
                      <Table.Th className={COL.products}>{main.productCount}</Table.Th>
                      <Table.Th className={COL.quantity}>{formatQuantity(main.totalQuantity)}</Table.Th>
                      <Table.Th className={COL.amount}>{formatMoney(main.totalAmount)}</Table.Th>
                      <Table.Th className={`${COL.percentCategory} font-medium`}>
                        {percentageFormatter.format(100)}%
                      </Table.Th>
                      <Table.Th className={`${COL.percentTotal} font-medium`}>
                        {formatPercent(main.totalAmount, totalAmount)}
                      </Table.Th>
                    </Table.Tr>
                  </Table.Tfoot>
                </Table>
              </div>
            </section>
          ))}
        </div>
      )}
    </ReportCard>
  );
}
