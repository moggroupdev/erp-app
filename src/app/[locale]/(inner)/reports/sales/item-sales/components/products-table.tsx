"use client";

import { useMemo } from "react";
import { Table } from "@mantine/core";
import { Package } from "lucide-react";
import ProtectedLink from "@/components/ui/protected-link";
import CopyButton from "@/components/ui/copy-button";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { useI18n } from "@/lib/i18n/hooks";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesItemSalesProductRow } from "@/types/reports";
import ReportCard from "../../components/report-card";
import { rankingTableColumns } from "./ranking-table-columns";

type ProductCategoryGroup = {
  mainCategoryId: string;
  mainCategoryTitle: string;
  products: SalesItemSalesProductRow[];
};

export default function ProductsTable({ data }: { data: SalesItemSalesProductRow[] }) {
  const { translate, translation } = useI18n();

  const groups = useMemo(() => {
    const byId = new Map<string, ProductCategoryGroup>();

    for (const row of data) {
      const existing = byId.get(row.mainCategoryId);
      if (existing) {
        existing.products.push(row);
        continue;
      }

      byId.set(row.mainCategoryId, {
        mainCategoryId: row.mainCategoryId,
        mainCategoryTitle: row.mainCategoryTitle,
        products: [row],
      });
    }

    return Array.from(byId.values());
  }, [data]);

  return (
    <ReportCard
      title={translate("MOG Products", "منتجات موج")}
      description={translate(
        "MOG products grouped by main category and ranked by the selected sort on active contract review lines.",
        "منتجات موج مجمّعة حسب الفئة الرئيسية ومرتبة حسب معيار الترتيب المحدد في بنود مراجعات العقود النشطة.",
      )}
      icon={Package}
      accent="teal"
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.mainCategoryId} className="space-y-3">
              <div className="rounded-xl bg-gray-50 px-4 py-2.5">
                <h4 className="text-sm font-semibold text-gray-800">{group.mainCategoryTitle}</h4>
                <p className="mt-0.5 text-xs text-gray-500">
                  {translate(
                    `${group.products.length} product${group.products.length === 1 ? "" : "s"}`,
                    `${group.products.length} منتج`,
                  )}
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl">
                <Table className="w-full table-fixed text-nowrap" verticalSpacing="sm" highlightOnHover>
                  <Table.Thead className="bg-gray-50">
                    <Table.Tr>
                      <Table.Th className={`${rankingTableColumns.index} text-gray-600`}>#</Table.Th>
                      <Table.Th className={`${rankingTableColumns.name} text-gray-600`}>
                        {translate("Product", "المنتج")}
                      </Table.Th>
                      <Table.Th className={`${rankingTableColumns.code} text-gray-600`}>
                        {translate("Code", "الكود")}
                      </Table.Th>
                      <Table.Th className={`${rankingTableColumns.quantity} text-gray-600`}>
                        {translate("Quantity", "الكمية")}
                      </Table.Th>
                      <Table.Th className={`${rankingTableColumns.contracts} text-gray-600`}>
                        {translate("Contract Reviews", "مراجعات العقود")}
                      </Table.Th>
                      <Table.Th className={`${rankingTableColumns.amount} text-gray-600`}>
                        {translate(`Amount (${translation.currency})`, `المبلغ (${translation.currency})`)}
                      </Table.Th>
                      <Table.Th className={`${rankingTableColumns.unpriced} text-gray-600`}>
                        {translate("Unpriced Lines", "بنود غير مسعّرة")}
                      </Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {group.products.map((row, index) => (
                      <Table.Tr key={row.code} className="text-gray-600">
                        <Table.Td className={`${rankingTableColumns.index} font-medium text-gray-400`}>{index + 1}</Table.Td>
                        <Table.Td className={`${rankingTableColumns.name} truncate font-medium text-gray-800`}>
                          <ProtectedLink
                            permission={PERMISSIONS.READ_PRODUCTS}
                            href={`/products/${row.code}`}
                            className="text-gray-800 hover:underline"
                            title={row.title}
                          >
                            {row.title}
                          </ProtectedLink>
                        </Table.Td>
                        <Table.Td className={rankingTableColumns.code}>
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-mono text-xs text-gray-500">{row.code}</span>
                            <CopyButton text={row.code} />
                          </div>
                        </Table.Td>
                        <Table.Td className={`${rankingTableColumns.quantity} font-semibold text-gray-800`}>
                          {formatQuantity(row.totalQuantity)}
                        </Table.Td>
                        <Table.Td className={rankingTableColumns.contracts}>{row.contractCount}</Table.Td>
                        <Table.Td className={`${rankingTableColumns.amount} font-semibold text-gray-800`}>
                          {formatMoney(row.totalAmount)}
                        </Table.Td>
                        <Table.Td className={rankingTableColumns.unpriced}>{row.unpricedLineCount}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                  <Table.Tfoot className="bg-gray-50">
                    <Table.Tr className="h-10 border-t border-b-0! border-gray-200 text-gray-700">
                      <Table.Th className={rankingTableColumns.index} />
                      <Table.Th className={rankingTableColumns.name}>
                        {translate("Total", "الإجمالي")}
                        <span className="ms-1 font-normal text-gray-500">({group.mainCategoryTitle})</span>
                      </Table.Th>
                      <Table.Th className={rankingTableColumns.code} />
                      <Table.Th className={rankingTableColumns.quantity}>
                        {formatQuantity(group.products.reduce((sum, row) => sum + row.totalQuantity, 0))}
                      </Table.Th>
                      {/* A contract can repeat across products, so contract reviews are not summed. */}
                      <Table.Th className={`${rankingTableColumns.contracts} font-normal text-gray-400`}>-</Table.Th>
                      <Table.Th className={`${rankingTableColumns.amount} font-semibold`}>
                        {formatMoney(group.products.reduce((sum, row) => sum + row.totalAmount, 0))}
                      </Table.Th>
                      <Table.Th className={rankingTableColumns.unpriced}>
                        {group.products.reduce((sum, row) => sum + row.unpricedLineCount, 0)}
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
