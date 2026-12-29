"use client";

import { useMemo, useState } from "react";
import { Button, Checkbox, SegmentedControl } from "@mantine/core";
import ContractBoqPrintDocument, {
  filterContractBoqByDepartments,
  getContractBoqDepartmentKey,
  getContractBoqDepartmentLabel,
  type ContractBoqSelectedLine,
  type ContractBoqView,
} from "@/components/documents/sales/contract-boq-print-document";
import Modal from "@/components/ui/modal";
import PrintDocument from "@/components/ui/print-document";
import { useI18n } from "@/lib/i18n/hooks";
import type { ContractDetailed } from "@/types/contract";
import type { ContractBoq } from "@/types/contract-boq";

type PrintOptionsProps = {
  contract: ContractDetailed;
  boq: ContractBoq;
  selectedLines: ContractBoqSelectedLine[];
  defaultView: ContractBoqView;
  onClose: () => void;
};

export default function PrintContractBoqModal({ opened, ...props }: PrintOptionsProps & { opened: boolean }) {
  const { translate } = useI18n();

  return (
    <Modal opened={opened} onClose={props.onClose} title={translate("Print BOQ", "طباعة جدول الكميات")}>
      <PrintOptions {...props} />
    </Modal>
  );
}

function PrintOptions({ contract, boq, selectedLines, defaultView, onClose }: PrintOptionsProps) {
  const { locale, translate } = useI18n();
  const allDepartmentKeys = useMemo(
    () => boq.groups.map((group) => getContractBoqDepartmentKey(group.department)),
    [boq.groups],
  );
  const [showProducts, setShowProducts] = useState(true);
  const [view, setView] = useState<ContractBoqView>(defaultView);
  const [departmentKeys, setDepartmentKeys] = useState<string[]>(allDepartmentKeys);

  const printBoq = useMemo(() => filterContractBoqByDepartments(boq, departmentKeys), [boq, departmentKeys]);
  const allSelected = printBoq.groups.length === boq.groups.length;

  return (
    <div className="flex flex-col gap-4">
      <Checkbox
        checked={showProducts}
        onChange={(event) => setShowProducts(event.currentTarget.checked)}
        label={translate("Include selected products", "تضمين المنتجات المختارة")}
        radius="md"
      />

      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium text-gray-800">{translate("Grouping", "طريقة العرض")}</p>
        <SegmentedControl
          fullWidth
          radius="md"
          value={view}
          onChange={(value) => setView(value as ContractBoqView)}
          data={[
            { value: "department", label: translate("By department", "حسب القسم") },
            { value: "total", label: translate("Total", "الإجمالي") },
          ]}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-gray-800">{translate("Departments", "الأقسام")}</p>
          <Button
            size="compact-xs"
            variant="subtle"
            color="haze"
            radius="md"
            onClick={() => setDepartmentKeys(allSelected ? [] : allDepartmentKeys)}
          >
            {allSelected ? translate("Clear", "مسح") : translate("Select all", "تحديد الكل")}
          </Button>
        </div>
        <Checkbox.Group value={departmentKeys} onChange={setDepartmentKeys}>
          <div className="flex max-h-[40vh] flex-col gap-2.5 overflow-y-auto rounded-xl border border-gray-200 p-3">
            {boq.groups.map((group) => {
              const key = getContractBoqDepartmentKey(group.department);
              return (
                <Checkbox
                  key={key}
                  value={key}
                  radius="md"
                  label={
                    <>
                      {getContractBoqDepartmentLabel(group.department, locale)}{" "}
                      <span className="text-xs text-gray-500 tabular-nums">({group.lines.length})</span>
                    </>
                  }
                />
              );
            })}
          </div>
        </Checkbox.Group>
        <p className="text-xs text-gray-500 tabular-nums">
          {printBoq.groups.length === 0
            ? translate("Select at least one department.", "اختر قسماً واحداً على الأقل.")
            : translate(
                `${printBoq.totals.length} materials will be printed.`,
                `عدد المواد التي ستُطبع: ${printBoq.totals.length}`,
              )}
        </p>
      </div>

      <div className="flex gap-2">
        <Button variant="light" color="dark" radius="md" fullWidth onClick={onClose}>
          {translate("Close", "إغلاق")}
        </Button>
        <PrintDocument
          title={translate(`BOQ - ${contract.code}`, `جدول الكميات - ${contract.code}`)}
          buttonLabel={translate("Print", "طباعة")}
          paperMarginX={12}
          paperMarginTop={12}
          paperMarginBottom={14}
          renderTrigger={({ onClick, disabled, label, icon }) => (
            <Button
              onClick={onClick}
              leftSection={icon}
              color="haze"
              radius="md"
              fullWidth
              disabled={disabled || printBoq.groups.length === 0}
            >
              {label}
            </Button>
          )}
        >
          <ContractBoqPrintDocument
            contract={contract}
            boq={printBoq}
            selectedLines={selectedLines}
            view={view}
            showProducts={showProducts}
            departmentsFiltered={!allSelected}
          />
        </PrintDocument>
      </div>
    </div>
  );
}
