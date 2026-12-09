"use client";

import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import ReportPageHeader from "@/components/ui/report-page-header";
import { ChartNoAxesCombined } from "lucide-react";
import ReportLinkCard from "./components/report-link-card";
import PermissionGuard from "@/components/guards/permission";
import {
  ACCOUNTING_REPORT_PERMISSIONS,
  MATERIAL_PURCHASING_REPORT_PERMISSIONS,
  MATERIAL_REPORT_PERMISSIONS,
  PRODUCTION_REPORT_PERMISSIONS,
  SALES_REPORT_PERMISSIONS,
} from "@/lib/constants/enums/permissions";

const PAGE_TITLE = { en: "Reports", ar: "التقارير" };

const PAGE_SUBTITLE = {
  en: "Operational and financial insights organized by business area, with reports grouped by domain.",
  ar: "رؤى تشغيلية ومالية مرتبة حسب مجال العمل، مع تقارير مصنّفة حسب المجال.",
};

export default function Page() {
  const { translate } = useI18n();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  return (
    <div className="space-y-6">
      <ReportPageHeader
        breadcrumbs={[{ label: { en: "Dashboard", ar: "الرئيسية" }, href: "/dashboard" }, { label: PAGE_TITLE }]}
        icon={ChartNoAxesCombined}
        title={translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
      />

      <main>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PermissionGuard permission={SALES_REPORT_PERMISSIONS}>
            <ReportLinkCard
              report={{
                label: { en: "Sales Reports", ar: "تقارير المبيعات" },
                description: {
                  en: "Sales analytics for contract reviews, starting with status, money, origin, and customer totals.",
                  ar: "تحليلات المبيعات لمراجعات العقود، بدءاً بإجماليات الحالة والمبالغ والأصل والعملاء.",
                },
                href: "/reports/sales",
              }}
            />
          </PermissionGuard>
          <PermissionGuard permission={MATERIAL_REPORT_PERMISSIONS}>
            <ReportLinkCard
              report={{
                label: { en: "Inventory Reports", ar: "تقارير المخزون" },
                description: {
                  en: "Inventory value, stock levels, and category performance across warehouse inventory.",
                  ar: "قيمة المخزون ومستوياته وأداء الفئات المختلفة عبر المواد المخزنة.",
                },
                href: "/reports/materials",
              }}
            />
          </PermissionGuard>
          <PermissionGuard permission={MATERIAL_PURCHASING_REPORT_PERMISSIONS}>
            <ReportLinkCard
              report={{
                label: { en: "Purchases Reports", ar: "تقارير المشتريات" },
                description: {
                  en: "Spending analytics for purchases, covering cost trends, supplier rankings, and price history.",
                  ar: "تحليلات الإنفاق على المشتريات، تشمل اتجاهات التكلفة وترتيب الموردين وتاريخ الأسعار.",
                },
                href: "/reports/purchasing-materials",
              }}
            />
          </PermissionGuard>
          <PermissionGuard permission={ACCOUNTING_REPORT_PERMISSIONS}>
            <ReportLinkCard
              report={{
                label: { en: "Accounting Reports", ar: "تقارير الحسابات" },
                description: {
                  en: "Invoice and financial reports for accounting, starting with supplier invoice detail by supplier.",
                  ar: "تقارير الفواتير والمالية للحسابات، بدءاً بتفاصيل فواتير المورد حسب المورد.",
                },
                href: "/reports/accounting",
              }}
            />
          </PermissionGuard>
          <PermissionGuard permission={PRODUCTION_REPORT_PERMISSIONS}>
            <ReportLinkCard
              report={{
                label: { en: "Production Reports", ar: "تقارير الإنتاج" },
                description: {
                  en: "Manufacturing readiness reports, starting with product BOM status follow-up across dimensions.",
                  ar: "تقارير جاهزية التصنيع، بدءاً بمتابعة حالات قوائم مواد المنتجات عبر الأبعاد.",
                },
                href: "/reports/production",
              }}
            />
          </PermissionGuard>
        </div>
      </main>
    </div>
  );
}
