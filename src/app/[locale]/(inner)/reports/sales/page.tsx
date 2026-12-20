"use client";

import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import ReportPageHeader from "@/components/ui/report-page-header";
import { BadgeDollarSign } from "lucide-react";
import ReportLinkCard from "../components/report-link-card";
import PermissionGuard from "@/components/guards/permission";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";

const PAGE_TITLE = {
  en: "Sales Reports",
  ar: "تقارير المبيعات",
};

const PAGE_SUBTITLE = {
  en: "Sales analytics for contract reviews and related commercial workflows.",
  ar: "تحليلات المبيعات لمراجعات العقود وسير العمل التجاري المرتبط بها.",
};

export default function Page() {
  const { translate } = useI18n();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[
          { label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" },
          { label: { en: "Reports", ar: "التقارير" }, href: "/reports" },
          { label: PAGE_TITLE },
        ]}
        icon={BadgeDollarSign}
        title={translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
      />

      <main>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PermissionGuard permission={PERMISSIONS.READ_SALES_CONTRACTS_SUMMARY_REPORT}>
            <ReportLinkCard
              report={{
                label: { en: "Contract Reviews Summary", ar: "ملخص مراجعات العقود" },
                description: {
                  en: "Status and money totals, monthly trend, origin mix, and top customers across contract reviews.",
                  ar: "إجماليات الحالة والمبالغ والاتجاه الشهري ومزيج الأصل وأعلى العملاء عبر مراجعات العقود.",
                },
                href: "/reports/sales/contracts-summary",
              }}
            />
          </PermissionGuard>

          <PermissionGuard permission={PERMISSIONS.READ_SALES_ITEM_SALES_REPORT}>
            <ReportLinkCard
              report={{
                label: { en: "Item Sales", ar: "مبيعات الأصناف" },
                description: {
                  en: "Full sales listing of MOG products by category, supplied products, and materials and spare parts from contract review lines.",
                  ar: "قائمة كاملة بمبيعات منتجات موج حسب الفئة والمنتجات الموردة والمواد وقطع الغيار من بنود مراجعات العقود.",
                },
                href: "/reports/sales/item-sales",
              }}
            />
          </PermissionGuard>

          <PermissionGuard permission={PERMISSIONS.READ_SALES_PRODUCT_HISTORY_REPORT}>
            <ReportLinkCard
              report={{
                label: { en: "Product Sales History", ar: "تاريخ مبيعات المنتج" },
                description: {
                  en: "Contract review sales lines and totals for one selected MOG product over time.",
                  ar: "بنود مبيعات مراجعات العقود والإجماليات لمنتج موج محدد عبر الوقت.",
                },
                href: "/reports/sales/product-history",
              }}
            />
          </PermissionGuard>

          <PermissionGuard permission={PERMISSIONS.READ_SALES_CUSTOMER_REPORT}>
            <ReportLinkCard
              report={{
                label: { en: "Customer Sales", ar: "مبيعات العميل" },
                description: {
                  en: "Contract reviews, totals, monthly trend, and products and materials bought by one selected customer.",
                  ar: "مراجعات العقود والإجماليات والاتجاه الشهري والمنتجات والمواد التي اشتراها عميل محدد.",
                },
                href: "/reports/sales/customer-sales",
              }}
            />
          </PermissionGuard>

          <PermissionGuard permission={PERMISSIONS.READ_SALES_CONTRACT_RECEPTION_REPORT}>
            <ReportLinkCard
              report={{
                label: { en: "Contract Review Follow-up", ar: "متابعة مراجعات العقود" },
                description: {
                  en: "Ordered and received quantities for every contract review, grouped by product, supplied-product, and material categories.",
                  ar: "الكميات المطلوبة والمستلمة لكل مراجعة عقد، مجمّعة حسب فئات المنتجات والمنتجات الموردة والمواد.",
                },
                href: "/reports/sales/contract-receptions",
              }}
            />
          </PermissionGuard>
        </div>
      </main>
    </div>
  );
}
