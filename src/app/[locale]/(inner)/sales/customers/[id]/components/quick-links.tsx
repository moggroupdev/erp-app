"use client";

import Link from "next/link";
import { ChartNoAxesCombined, ChevronRight } from "lucide-react";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import useHasPermission from "@/hooks/use-has-permission";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";

export default function CustomerQuickLinks({ customerId }: { customerId: string }) {
  const { translate } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const canReadSalesCustomerReport = useHasPermission(PERMISSIONS.READ_SALES_CUSTOMER_REPORT);

  if (!canReadSalesCustomerReport) return null;

  return (
    <section className="mt-4 flex flex-col gap-3">
      <h4 className="text-lg font-semibold text-gray-900">{translate("Quick Links", "روابط سريعة")}</h4>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href={getLocalizedHref(`/reports/sales/customer-sales?customerId=${customerId}`)}
          className="group flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3 transition-colors hover:border-haze-200"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <ChartNoAxesCombined size={18} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-gray-900 group-hover:text-haze-800">
                {translate("Customer Sales", "مبيعات العميل")}
              </span>
              <span className="text-xs text-gray-500">
                {translate("View sales report for this customer", "عرض تقرير المبيعات لهذا العميل")}
              </span>
            </div>
          </div>

          <ChevronRight
            size={16}
            className={`shrink-0 text-gray-400 group-hover:text-haze-600 ${translate("", "rotate-180")}`}
          />
        </Link>
      </div>
    </section>
  );
}
