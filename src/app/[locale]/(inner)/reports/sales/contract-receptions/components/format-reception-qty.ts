import type { Locale } from "@/lib/i18n/config";
import {
  getMaterialUnitLabel,
  getMaterialUnitShortLabel,
  type MaterialUnit,
} from "@/lib/constants/enums/material-units";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesContractReceptionQty, SalesContractReceptionRow } from "@/types/reports";

export function formatReceptionQty(
  cell: SalesContractReceptionQty | undefined,
  locale: Locale,
  options?: { blankZero?: boolean },
) {
  if (!cell) return options?.blankZero ? "" : formatQuantity(0);

  if (cell.parts && cell.parts.length > 0) {
    return cell.parts
      .map((part) => `${formatQuantity(part.quantity)} ${getMaterialUnitLabel(part.unit, locale)}`)
      .join(", ");
  }

  const quantity = cell.quantity ?? 0;
  if (options?.blankZero && quantity === 0) return "";
  if (cell.unit && cell.unit !== "count") {
    return `${formatQuantity(quantity)} ${getMaterialUnitLabel(cell.unit, locale)}`;
  }
  return formatQuantity(quantity);
}

export function formatReceptionQtyLines(
  cell: SalesContractReceptionQty | undefined,
  locale: Locale,
  options?: { blankZero?: boolean; shortUnits?: boolean },
) {
  const unitLabel = options?.shortUnits ? getMaterialUnitShortLabel : getMaterialUnitLabel;

  if (!cell) return options?.blankZero ? [] : [formatQuantity(0)];

  if (cell.parts && cell.parts.length > 0) {
    return cell.parts.map((part) => `${formatQuantity(part.quantity)} ${unitLabel(part.unit, locale)}`);
  }

  const quantity = cell.quantity ?? 0;
  if (options?.blankZero && quantity === 0) return [];
  if (cell.unit && cell.unit !== "count") {
    return [`${formatQuantity(quantity)} ${unitLabel(cell.unit, locale)}`];
  }
  return [formatQuantity(quantity)];
}

function qtyParts(cell: SalesContractReceptionQty | undefined) {
  const parts = new Map<MaterialUnit, number>();
  if (!cell) return parts;

  if (cell.parts && cell.parts.length > 0) {
    for (const part of cell.parts) {
      if (part.quantity === 0) continue;
      parts.set(part.unit, (parts.get(part.unit) ?? 0) + part.quantity);
    }
    return parts;
  }

  if (cell.quantity && cell.unit) parts.set(cell.unit, cell.quantity);
  return parts;
}

function addParts(target: Map<MaterialUnit, number>, source: Map<MaterialUnit, number>) {
  for (const [unit, quantity] of source) {
    target.set(unit, (target.get(unit) ?? 0) + quantity);
  }
}

function orderedParts(cells: Record<string, SalesContractReceptionQty>) {
  const parts = new Map<MaterialUnit, number>();
  for (const cell of Object.values(cells)) addParts(parts, qtyParts(cell));
  return parts;
}

function receivedCoversOrdered(ordered: Map<MaterialUnit, number>, received: Map<MaterialUnit, number>) {
  for (const [unit, quantity] of ordered) {
    if (quantity <= 0) continue;
    if ((received.get(unit) ?? 0) + 1e-9 < quantity) return false;
  }
  return true;
}

export function isContractReviewFullyReceived(row: SalesContractReceptionRow) {
  const productsOrdered = orderedParts(row.products);
  const suppliedOrdered = orderedParts(row.suppliedProducts);
  const materialsOrdered = orderedParts(row.materials);
  const hasOrdered = [...productsOrdered.values(), ...suppliedOrdered.values(), ...materialsOrdered.values()].some(
    (quantity) => quantity > 0,
  );

  if (!hasOrdered) return false;

  return (
    receivedCoversOrdered(productsOrdered, qtyParts(row.productsReceived)) &&
    receivedCoversOrdered(suppliedOrdered, qtyParts(row.suppliedReceived)) &&
    receivedCoversOrdered(materialsOrdered, qtyParts(row.materialsReceived))
  );
}
