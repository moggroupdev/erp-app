"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button, Menu } from "@mantine/core";
import { ArrowLeft, History, Package } from "lucide-react";
import ProductUnitPrintDocument from "@/components/documents/products/product-unit-print-document";
import ActionsMenu from "@/components/ui/actions-menu";
import CopyButton from "@/components/ui/copy-button";
import PrintDocument from "@/components/ui/print-document";
import RefetchButton from "@/components/ui/refetch-button";
import ErrorSection from "@/components/ui/sections/error";
import LoadingSection from "@/components/ui/sections/loading";
import useDocumentTitle from "@/hooks/use-document-title";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import productUnitsApi from "@/lib/api/product-units";
import { queryKeys } from "@/lib/api/query-keys";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { staleTimes } from "@/lib/constants/stale-times";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import ProductUnitDetails from "./components/product-unit-details";
import ProductUnitTimeline from "./components/product-unit-timeline";

const PAGE_TITLE = { en: "Product Unit", ar: "المعدّة" };

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const router = useRouter();
  const href = useLocaleHref();
  const { id } = useParams<{ id: string }>();
  const privateRequest = usePrivateRequest();
  const canReadAuditLogs = useHasPermission(PERMISSIONS.READ_AUDIT_LOGS);

  const {
    data: unit,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.productUnits.detail(id),
    queryFn: ({ signal }) => productUnitsApi.get({ privateRequest, id, signal }),
    staleTime: staleTimes.productUnits,
  });

  const documentTitle = unit
    ? translate(`${PAGE_TITLE.en} ${unit.serialNumber}`, `${PAGE_TITLE.ar} ${unit.serialNumber}`)
    : translate(PAGE_TITLE.en, PAGE_TITLE.ar);

  useDocumentTitle(documentTitle, "dashboard");

  return (
    <div className="flex min-h-full flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-3 py-3 sm:px-5 sm:py-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            className="inline-flex! size-10! shrink-0 items-center justify-center p-0! max-sm:size-[34px]! max-sm:[&_svg]:size-4!"
            onClick={() => router.back()}
            title={translation.back}
            variant="light"
            color="dark"
            radius={20}
            p={0}
          >
            <ArrowLeft size={18} style={{ transform: `rotateY(${translate("0", "180deg")})` }} />
          </Button>

          <div className="bg-haze-50 text-haze-600 flex size-11 shrink-0 items-center justify-center rounded-xl">
            <Package size={20} strokeWidth={1.75} />
          </div>

          <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] font-semibold tracking-wide text-gray-500">
                {translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
              </span>
              <span className="hidden text-xs text-gray-400 sm:inline">{translate("Serial number", "الرقم التسلسلي")}</span>
            </div>

            <span className="bg-haze-100 hidden h-8 w-px shrink-0 sm:block" aria-hidden />

            {unit ? (
              <div className="inline-flex min-w-0 items-center gap-2">
                <h1 className="text-haze-700 m-0 font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                  {unit.serialNumber}
                </h1>
                <CopyButton text={unit.serialNumber} />
              </div>
            ) : (
              <h1 className="m-0 text-lg font-semibold text-gray-900 sm:text-2xl">
                {translate(PAGE_TITLE.en, PAGE_TITLE.ar)}
              </h1>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
          <ActionsMenu>
            {unit && (
              <PrintDocument
                title={translate(
                  `${PAGE_TITLE.en} Sheet - ${unit.serialNumber}`,
                  `بطاقة المعدّة - ${unit.serialNumber}`,
                )}
                buttonLabel={translate("Print product unit sheet", "طباعة بطاقة المعدّة")}
                buttonType="menu"
                paperWidth={210}
                paperHeight={297}
                paperMarginX={12}
                paperMarginTop={7}
                paperMarginBottom={14}
              >
                <ProductUnitPrintDocument unit={unit} />
              </PrintDocument>
            )}
            {unit && canReadAuditLogs && (
              <Menu.Item
                component={Link}
                href={href(`/organization/audit-logs?tableName=product_units&recordId=${unit.id}`)}
                leftSection={<History size={14} />}
              >
                {translate("View audit log", "عرض سجل التدقيق")}
              </Menu.Item>
            )}
          </ActionsMenu>
        </div>
      </header>

      {isFetching ? (
        <LoadingSection message={translate("Loading product unit...", "جاري تحميل المعدّة...")} />
      ) : error ? (
        <ErrorSection
          errorTitle={translate("Error loading product unit", "خطأ في تحميل المعدّة")}
          errorMessage={getErrorMessage(locale, error)}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : (
        unit && (
          <div className="flex flex-col gap-4">
            <ProductUnitDetails unit={unit} />
            <ProductUnitTimeline unit={unit} />
          </div>
        )
      )}
    </div>
  );
}
