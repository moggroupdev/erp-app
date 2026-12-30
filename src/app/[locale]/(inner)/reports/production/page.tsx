"use client";

import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import ReportPageHeader from "@/components/ui/report-page-header";
import { Factory } from "lucide-react";
import ReportLinkCard from "../components/report-link-card";
import PermissionGuard from "@/components/guards/permission";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";

const PAGE_TITLE = {
  en: "Production Reports",
  ar: "تقارير الإنتاج",
};

const PAGE_SUBTITLE = {
  en: "Manufacturing readiness reports for product BOMs and related production workflows.",
  ar: "تقارير جاهزية التصنيع لقوائم مواد المنتجات وسير عمل الإنتاج المرتبط بها.",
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
        icon={Factory}
        title={translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
        subtitle={translate(PAGE_SUBTITLE.en, PAGE_SUBTITLE.ar)}
      />

      <main>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PermissionGuard permission={PERMISSIONS.READ_PRODUCT_BOM_FOLLOW_UP_REPORT}>
            <ReportLinkCard
              report={{
                label: { en: "Product BOM Follow-up", ar: "متابعة قوائم مواد المنتجات" },
                description: {
                  en: "Track BOM status across manufactured product dimensions, with readiness stats and a filterable list.",
                  ar: "متابعة حالات قوائم المواد عبر مقاسات المنتجات المصنّعة، مع إحصائيات الجاهزية وقائمة قابلة للتصفية.",
                },
                href: "/reports/production/bom-follow-up",
              }}
            />
          </PermissionGuard>
        </div>
      </main>
    </div>
  );
}
