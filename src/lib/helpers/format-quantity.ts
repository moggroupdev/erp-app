import type { MaterialUnit } from "@/lib/constants/enums/material-units";
import { formatCompactNumber } from "@/lib/helpers/format-compact-number";
import { getEnteredQuantityInBaseUnit, resolveDisplayUnit, toDisplayQuantity } from "@/lib/helpers/unit-conversion";

const QUANTITY_MAX_FRACTION_DIGITS = 5;
const QUANTITY_ABOVE_ONE_MAX_FRACTION_DIGITS = 3;

function trimTrailingZeros(fixed: string): string {
  const trimmed = fixed.replace(/\.?0+$/, "");
  return trimmed === "-0" ? "0" : trimmed;
}

function fractionDigitCount(formatted: string): number {
  return formatted.split(".")[1]?.length ?? 0;
}

/**
 * Format a quantity for display.
 * Below 1: keep the current cap of 5 decimal places.
 * 1 or more: cap at 3 decimal places after that normalization.
 * Trailing zeros are trimmed.
 */
export function formatQuantity(value: number | string): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value);

  const normalized = trimTrailingZeros(num.toFixed(10));
  let displayed = normalized;

  if (fractionDigitCount(normalized) > QUANTITY_MAX_FRACTION_DIGITS) {
    displayed = trimTrailingZeros(num.toFixed(QUANTITY_MAX_FRACTION_DIGITS));
  }

  if (Math.abs(Number(displayed)) < 1) return displayed;

  if (fractionDigitCount(displayed) > QUANTITY_ABOVE_ONE_MAX_FRACTION_DIGITS) {
    return trimTrailingZeros(Number(displayed).toFixed(QUANTITY_ABOVE_ONE_MAX_FRACTION_DIGITS));
  }

  return displayed;
}

/** Chart axis tick: compact k/M for large quantities, otherwise the shared quantity display. */
export function formatQuantityChartTick(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  if (Math.abs(value) >= 1000) return formatCompactNumber(value);
  return formatQuantity(value);
}

/** Format a base-unit quantity after converting it to the target display unit. */
export function formatBaseQuantityForDisplay(baseQuantity: number, factor: number): string {
  return formatQuantity(toDisplayQuantity(baseQuantity, factor));
}

/** @deprecated Use `formatBaseQuantityForDisplay` — input quantity must be in the material's base unit. */
export function formatDisplayQuantity(baseQuantity: number, factor: number): string {
  return formatBaseQuantityForDisplay(baseQuantity, factor);
}

type UnitConvertibleMaterial = {
  unitOfMeasurement: MaterialUnit;
  unitConversions: { unit: MaterialUnit; conversionFactorToBase: number }[];
};

/** Format an entered-unit quantity for display in another unit. */
export function formatEnteredQuantityForDisplay(
  enteredQuantity: number,
  enteredUnit: MaterialUnit,
  displayUnit: MaterialUnit,
  material: UnitConvertibleMaterial,
): string {
  if (enteredUnit === displayUnit) return formatQuantity(enteredQuantity);

  const baseQuantity = getEnteredQuantityInBaseUnit(enteredQuantity, enteredUnit, material);
  const { factor } = resolveDisplayUnit(displayUnit, material.unitOfMeasurement, material.unitConversions);

  return formatQuantity(toDisplayQuantity(baseQuantity, factor));
}

/** @deprecated Use `formatEnteredQuantityForDisplay`. */
export const formatQuantityInUnit = formatEnteredQuantityForDisplay;
