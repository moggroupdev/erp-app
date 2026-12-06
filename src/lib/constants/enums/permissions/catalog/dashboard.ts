import type { PermissionDomainDefinition } from "../types";

export const DASHBOARD_DOMAIN = {
  domain: "dashboard",
  label: { en: "Dashboard", ar: "الرئيسية" },
  resources: [
    {
      key: "analytics",
      label: { en: "Analytics", ar: "التحليلات" },
      permissions: {
        show_analytics: { en: "Show analytics", ar: "عرض التحليلات" },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
