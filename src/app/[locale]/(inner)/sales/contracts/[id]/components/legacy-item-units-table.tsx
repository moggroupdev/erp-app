"use client";

import { ActionIcon, Button, Table, TextInput, Tooltip } from "@mantine/core";
import { Dices, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import {
  isImportedSource,
  minProductQuantity,
  normalizeSerialDigits,
  type ItemDraft,
  type UnitDraft,
} from "../../legacy/create/form-state";

function createRandomSerial(used: Set<string>) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const serial = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => String(byte % 10)).join("");
    if (!used.has(serial)) return serial;
  }
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => String(byte % 10)).join("");
}

function serialLocked(unit: UnitDraft) {
  return !!unit.id;
}

export default function LegacyItemUnitsTable({
  item,
  reservedSerials,
  onChange,
}: {
  item: ItemDraft;
  reservedSerials: Set<string>;
  onChange: (next: ItemDraft) => void;
}) {
  const { translate } = useI18n();
  const imported = isImportedSource(item.sourceType);
  const filledCount = item.units.filter((unit) => unit.serialNumber.trim().length === 12).length;
  const fillableUnits = item.units.filter((unit) => !serialLocked(unit) && unit.serialNumber.trim().length !== 12);
  const canRemoveUnused = item.units.length > minProductQuantity(item);

  function patchUnit(unitKey: string, patch: Partial<UnitDraft>) {
    onChange({
      ...item,
      units: item.units.map((unit) => (unit.key === unitKey ? { ...unit, ...patch } : unit)),
    });
  }

  function usedSerials(exceptUnitKey?: string) {
    const used = new Set(reservedSerials);
    for (const unit of item.units) {
      if (exceptUnitKey && unit.key === exceptUnitKey) continue;
      const serial = unit.serialNumber.trim();
      if (serial) used.add(serial);
    }
    return used;
  }

  function removeUnusedUnit(unitKey: string) {
    const unit = item.units.find((entry) => entry.key === unitKey);
    if (!unit || unit.isInUse) return;
    if (item.units.length <= minProductQuantity(item)) return;
    const units = item.units.filter((entry) => entry.key !== unitKey);
    onChange({ ...item, units, quantity: units.length });
  }

  function fillEmptySerials() {
    const used = usedSerials();
    onChange({
      ...item,
      units: item.units.map((unit) => {
        if (serialLocked(unit) || unit.serialNumber.trim().length === 12) return unit;
        const serialNumber = createRandomSerial(used);
        used.add(serialNumber);
        return { ...unit, serialNumber };
      }),
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h4 className="text-sm font-semibold text-gray-900">{translate("Product units", "وحدات المنتج")}</h4>
          <span
            className={[
              "rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
              filledCount === item.units.length ? "bg-teal-100 text-teal-700" : "bg-ochre-100 text-ochre-800",
            ].join(" ")}
          >
            {filledCount}/{item.units.length}
          </span>
        </div>
        {fillableUnits.length > 0 ? (
          <Button
            type="button"
            variant="light"
            color="haze"
            size="compact-sm"
            leftSection={<Dices size={14} />}
            onClick={fillEmptySerials}
          >
            {translate("Fill empty serials", "تعبئة الأرقام الفارغة")}
          </Button>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <Table className="w-full table-fixed" verticalSpacing="xs" highlightOnHover>
          <Table.Thead>
            <Table.Tr className="bg-gray-50">
              <Table.Th w="8%">#</Table.Th>
              <Table.Th w={imported ? "36%" : "54%"}>{translate("Serial", "الرقم المسلسل")}</Table.Th>
              {imported ? <Table.Th w="30%">{translate("Supplier serial", "مسلسل المورد")}</Table.Th> : null}
              <Table.Th w="14%">{translate("Status", "الحالة")}</Table.Th>
              <Table.Th w="12%">{translate("Actions", "إجراءات")}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {item.units.map((unit, unitIndex) => {
              const locked = serialLocked(unit);
              const serialComplete = unit.serialNumber.trim().length === 12;
              const inUse = !!unit.isInUse;

              return (
                <Table.Tr key={unit.key} className={inUse ? "bg-ochre-50/60" : undefined}>
                  <Table.Td className="tabular-nums text-gray-500">{unitIndex + 1}</Table.Td>
                  <Table.Td>
                    {locked ? (
                      <span className="font-mono text-sm font-semibold text-gray-800">{unit.serialNumber}</span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <TextInput
                          value={unit.serialNumber}
                          onChange={(event) => {
                            patchUnit(unit.key, {
                              serialNumber: normalizeSerialDigits(event.currentTarget.value).slice(0, 12),
                            });
                          }}
                          placeholder={translate("Enter 12-digit serial", "أدخل رقمًا تسلسليًا من 12 رقمًا")}
                          maxLength={12}
                          inputMode="numeric"
                          required
                          size="sm"
                          radius="md"
                          className="min-w-0 flex-1"
                          classNames={{ input: "font-mono tabular-nums" }}
                          error={unit.serialNumber.length > 0 && !serialComplete}
                        />
                        <Tooltip label={translate("Generate serial number", "توليد رقم تسلسلي")} withArrow>
                          <ActionIcon
                            type="button"
                            variant="light"
                            color="haze"
                            size={34}
                            aria-label={translate("Generate serial number", "توليد رقم تسلسلي")}
                            onClick={() =>
                              patchUnit(unit.key, { serialNumber: createRandomSerial(usedSerials(unit.key)) })
                            }
                          >
                            <Dices size={14} />
                          </ActionIcon>
                        </Tooltip>
                      </div>
                    )}
                  </Table.Td>
                  {imported ? (
                    <Table.Td>
                      {locked ? (
                        <span className="text-sm font-medium text-gray-800">
                          {unit.supplierSerialNumber || "-"}
                        </span>
                      ) : (
                        <TextInput
                          value={unit.supplierSerialNumber}
                          onChange={(event) => patchUnit(unit.key, { supplierSerialNumber: event.currentTarget.value })}
                          placeholder={translate("Enter supplier serial", "أدخل الرقم التسلسلي للمورد")}
                          required
                          size="sm"
                          radius="md"
                        />
                      )}
                    </Table.Td>
                  ) : null}
                  <Table.Td>
                    {inUse ? (
                      <span className="bg-ochre-100 text-ochre-800 rounded-md px-1.5 py-0.5 text-[11px] font-medium">
                        {translate("In use", "مستخدمة")}
                      </span>
                    ) : locked ? (
                      <span className="text-xs text-gray-500">{translate("Saved", "محفوظة")}</span>
                    ) : (
                      <span className="text-xs text-gray-500">{translate("New", "جديدة")}</span>
                    )}
                  </Table.Td>
                  <Table.Td>
                    {!inUse && locked && canRemoveUnused ? (
                      <Tooltip label={translate("Remove unit", "حذف الوحدة")} withArrow>
                        <ActionIcon
                          type="button"
                          variant="subtle"
                          color="clay"
                          size={28}
                          aria-label={translate("Remove unit", "حذف الوحدة")}
                          onClick={() => removeUnusedUnit(unit.key)}
                        >
                          <Trash2 size={14} />
                        </ActionIcon>
                      </Tooltip>
                    ) : null}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </div>
    </div>
  );
}
