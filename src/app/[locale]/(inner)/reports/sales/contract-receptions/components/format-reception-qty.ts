import type { Locale } from "@/lib/i18n/config";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { formatQuantity } from "@/lib/helpers/format-quantity";
import type { SalesContractReceptionQty } from "@/types/reports";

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
