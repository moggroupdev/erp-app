"use client";

import { useState } from "react";
import { Button, Checkbox } from "@mantine/core";
import Modal from "@/components/ui/modal";
import PrintDocument from "@/components/ui/print-document";
import ProductionBomFollowUpPrintDocument from "@/components/documents/production/production-bom-follow-up-print-document";
import { useI18n } from "@/lib/i18n/hooks";
import type {
  ProductionBomFollowUpByCategory,
  ProductionBomFollowUpDimension,
  ProductionBomFollowUpOverview,
} from "@/types/reports";
import type { PrintAppliedFilter } from "@/components/documents/components/print-applied-filters";

export default function PrintBomFollowUpModal({
  opened,
  close,
  printTitle,
  reportTitle,
  overview,
  byCategory,
  dimensions,
  appliedFilters,
}: {
  opened: boolean;
  close: () => void;
  printTitle: string;
  reportTitle: string;
  overview: ProductionBomFollowUpOverview;
  byCategory: ProductionBomFollowUpByCategory[];
  dimensions: ProductionBomFollowUpDimension[];
  appliedFilters: PrintAppliedFilter[];
}) {
  const { translate } = useI18n();
  const [includeKpis, setIncludeKpis] = useState(true);
  const [includeCategories, setIncludeCategories] = useState(true);

  function handleClose() {
    close();
    setTimeout(() => {
      setIncludeKpis(true);
      setIncludeCategories(true);
    }, 250);
  }

  return (
    <Modal opened={opened} onClose={handleClose} title={translate("Print Report", "طباعة التقرير")}>
      <div className="flex flex-col gap-4">
        <p className="-mt-1 text-sm text-gray-500">
          {translate(
            "Choose which summary sections to include. The bills of materials list is always printed.",
            "اختر أقسام الملخص المراد تضمينها. تُطبع قائمة المواد دائماً.",
          )}
        </p>

        <div className="flex flex-col gap-2 rounded-xl border border-gray-200 px-3 py-2.5">
          <Checkbox
            checked={includeKpis}
            onChange={(event) => setIncludeKpis(event.currentTarget.checked)}
            label={translate("Include KPIs", "تضمين مؤشرات الأداء")}
            radius="md"
          />
          <Checkbox
            checked={includeCategories}
            onChange={(event) => setIncludeCategories(event.currentTarget.checked)}
            label={translate("Include categories", "تضمين الفئات")}
            radius="md"
          />
        </div>

        <div className="flex gap-2">
          <Button variant="light" color="dark" radius="md" fullWidth onClick={handleClose}>
            {translate("Close", "إغلاق")}
          </Button>
          <PrintDocument
            title={printTitle}
            buttonLabel={translate("Print", "طباعة")}
            paperWidth={297}
            paperHeight={210}
            renderTrigger={({ onClick, disabled, label, icon }) => (
              <Button onClick={onClick} leftSection={icon} color="haze" radius="md" fullWidth disabled={disabled}>
                {label}
              </Button>
            )}
          >
            <ProductionBomFollowUpPrintDocument
              title={reportTitle}
              overview={overview}
              byCategory={byCategory}
              dimensions={dimensions}
              appliedFilters={appliedFilters}
              includeKpis={includeKpis}
              includeCategories={includeCategories}
            />
          </PrintDocument>
        </div>
      </div>
    </Modal>
  );
}
