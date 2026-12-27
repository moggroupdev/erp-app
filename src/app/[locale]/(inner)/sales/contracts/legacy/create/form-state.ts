import type { ProductDimension } from "@/types/product";
import {
  getSalesLineKind,
  SALES_LINE_KINDS,
  salesLineKindToItemType,
  type SalesLineKind,
} from "@/lib/constants/enums/derived/sales-line-kinds";
import { LINE_ITEM_TYPES, type LineItemType } from "@/lib/constants/enums/line-item-types";
import { PRODUCT_BOM_STATUSES } from "@/lib/constants/enums/product-bom-status";
import { PRODUCT_SOURCE_TYPES, type ProductSourceType } from "@/lib/constants/enums/product-source-types";
import { MATERIAL_UNITS, type MaterialUnit } from "@/lib/constants/enums/material-units";
import { dateOnlyToTwoPmIso, toDatePickerValue } from "@/lib/helpers/datetime-picker";
import type {
  ContractDetailed,
  ContractItem,
  CreateLegacyContractDto,
  CreateLegacyContractItemDto,
  UpdateLegacyContractDto,
  UpdateLegacyContractItemDto,
  UpdateLegacyContractLineDto,
} from "@/types/contract";
import type { MaterialUnitConversionSummary } from "@/types/material";

export type UnitDraft = {
  key: string;
  id?: string;
  serialNumber: string;
  supplierSerialNumber: string;
  productionFinishedAt: string | null;
  isInUse?: boolean;
};

export type ItemDraft = {
  key: string;
  id?: string;
  /** UI kind (product / material / supplied_product). Persisted itemType stays product | material. */
  lineKind: SalesLineKind;
  itemType: LineItemType;
  productCode: string | null;
  productTitle: string;
  sourceType: ProductSourceType | null;
  dimensions: ProductDimension[];
  productDimensionId: string | null;
  materialCode: string | null;
  materialTitle: string;
  materialBaseUnit: MaterialUnit | null;
  materialUnitConversions: MaterialUnitConversionSummary[];
  unitOfMeasurementSelected: MaterialUnit | null;
  title: string;
  unitPrice: number | "";
  quantity: number | "";
  notes: string;
  units: UnitDraft[];
  isInUse?: boolean;
};

export type LegacyFormInitial = {
  customerId: string;
  customerName: string;
  customerCode: string;
  legacyNumber: string;
  legacyWorkOrderNumber: string;
  createdAt: string | null;
  startedAt: string | null;
  deliveryTime: string | null;
  items: ItemDraft[];
};

type Translate = (en: string, ar: string) => string;

const SERIAL_PATTERN = /^\d{12}$/;

/** Convert Eastern/Persian digits to ASCII, then keep digits only. */
export function normalizeSerialDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "");
}

export function createKey(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyUnit(): UnitDraft {
  return {
    key: createKey("unit"),
    serialNumber: "",
    supplierSerialNumber: "",
    productionFinishedAt: null,
  };
}

export function createEmptyItem(lineKind: SalesLineKind = SALES_LINE_KINDS.PRODUCT): ItemDraft {
  const itemType = salesLineKindToItemType(lineKind);
  return {
    key: createKey("item"),
    lineKind,
    itemType,
    productCode: null,
    productTitle: "",
    sourceType: null,
    dimensions: [],
    productDimensionId: null,
    materialCode: null,
    materialTitle: "",
    materialBaseUnit: null,
    materialUnitConversions: [],
    unitOfMeasurementSelected: lineKind === SALES_LINE_KINDS.SUPPLIED_PRODUCT ? MATERIAL_UNITS.COUNT : null,
    title: "",
    unitPrice: "",
    quantity: itemType === LINE_ITEM_TYPES.PRODUCT || lineKind === SALES_LINE_KINDS.SUPPLIED_PRODUCT ? 1 : "",
    notes: "",
    units: itemType === LINE_ITEM_TYPES.PRODUCT ? [createEmptyUnit()] : [],
  };
}

export function isImportedSource(sourceType: ProductSourceType | null) {
  return sourceType === PRODUCT_SOURCE_TYPES.IMPORTED;
}

export function isProductDraft(item: ItemDraft) {
  return item.lineKind === SALES_LINE_KINDS.PRODUCT;
}

export function isMaterialDraft(item: ItemDraft) {
  return item.lineKind === SALES_LINE_KINDS.MATERIAL || item.lineKind === SALES_LINE_KINDS.SUPPLIED_PRODUCT;
}

export function isSuppliedProductDraft(item: ItemDraft) {
  return item.lineKind === SALES_LINE_KINDS.SUPPLIED_PRODUCT;
}

export function isWarehouseMaterialDraft(item: ItemDraft) {
  return item.lineKind === SALES_LINE_KINDS.MATERIAL;
}

export function unitHasContent(unit: UnitDraft) {
  return unit.serialNumber.trim() !== "" || unit.supplierSerialNumber.trim() !== "" || !!unit.productionFinishedAt;
}

export function isItemUntouched(item: ItemDraft) {
  if (isMaterialDraft(item)) {
    const defaultUnit =
      isSuppliedProductDraft(item) && item.unitOfMeasurementSelected === MATERIAL_UNITS.COUNT
        ? true
        : item.unitOfMeasurementSelected == null;
    return (
      item.materialCode == null &&
      item.title.trim() === "" &&
      item.unitPrice === "" &&
      (item.quantity === "" || item.quantity === 1) &&
      item.notes.trim() === "" &&
      defaultUnit
    );
  }

  return (
    item.productCode == null &&
    item.title.trim() === "" &&
    item.unitPrice === "" &&
    item.quantity === 1 &&
    item.notes.trim() === "" &&
    item.units.length === 1 &&
    !unitHasContent(item.units[0])
  );
}

export function selectedDimension(item: ItemDraft) {
  return item.dimensions.find((dimension) => dimension.id === item.productDimensionId) ?? null;
}

export function inUseUnitCount(item: Pick<ItemDraft, "units">) {
  return item.units.filter((unit) => unit.isInUse).length;
}

export function minProductQuantity(item: Pick<ItemDraft, "units">) {
  return Math.max(1, inUseUnitCount(item));
}

export function lineIdentityLocked(item: ItemDraft) {
  return !!item.isInUse || inUseUnitCount(item) > 0;
}

export function droppedUnitsHaveContent(units: UnitDraft[], nextQuantity: number) {
  if (nextQuantity >= units.length) return false;
  const keptKeys = new Set(unitsForQuantity(units, nextQuantity).map((unit) => unit.key));
  return units.some((unit) => !keptKeys.has(unit.key) && unitHasContent(unit));
}

export function unitsForQuantity(units: UnitDraft[], quantity: number): UnitDraft[] {
  if (quantity < 1) return units;
  if (units.length === quantity) return units;
  if (units.length < quantity) {
    return [...units, ...Array.from({ length: quantity - units.length }, () => createEmptyUnit())];
  }

  let toDrop = units.length - quantity;
  const kept = [...units];
  for (let index = kept.length - 1; index >= 0 && toDrop > 0; index--) {
    if (kept[index].isInUse) continue;
    kept.splice(index, 1);
    toDrop--;
  }
  return kept;
}

export function lineTitle(item: ItemDraft) {
  const title = item.title.trim();
  if (title) return title;
  if (isMaterialDraft(item)) return item.materialTitle.trim();
  return item.productTitle.trim();
}

export function productItems(items: ItemDraft[]) {
  return items.filter(isProductDraft);
}

export function validateContractStep(
  input: {
    customerId: string | null;
    legacyNumber: string;
    legacyWorkOrderNumber: string;
    createdAt: string | null;
    startedAt: string | null;
    deliveryTime: string | null;
  },
  translate: Translate,
) {
  if (!input.customerId) return translate("Choose a customer.", "اختر عميلاً.");
  if (!input.legacyNumber.trim()) return translate("Enter the legacy contract review number.", "أدخل رقم مراجعة العقد.");
  if (!input.legacyWorkOrderNumber.trim()) return translate("Enter the legacy work order number.", "أدخل رقم أمر الشغل.");
  const { createdAt, startedAt, deliveryTime } = input;

  if (!createdAt || !dateOnlyToTwoPmIso(createdAt)) {
    return translate("Choose the contract review date.", "اختر تاريخ مراجعة العقد.");
  }
  if (!startedAt || !dateOnlyToTwoPmIso(startedAt)) {
    return translate("Choose the work order start date.", "اختر تاريخ بداية أمر الشغل.");
  }
  if (!deliveryTime || !dateOnlyToTwoPmIso(deliveryTime)) {
    return translate("Choose the delivery date.", "اختر تاريخ التسليم.");
  }

  // Order: contract review date → work order start → delivery planned (same day allowed).
  if (startedAt < createdAt) {
    return translate(
      "Work order start date cannot be earlier than the contract review date.",
      "لا يمكن أن يسبق تاريخ بدء أمر الشغل تاريخ مراجعة العقد.",
    );
  }
  if (deliveryTime < startedAt) {
    return translate(
      "Delivery planned date cannot be earlier than the work order start date.",
      "لا يمكن أن يسبق تاريخ التسليم المخطط تاريخ بدء أمر الشغل.",
    );
  }

  return null;
}

export function validateItemsStep(items: ItemDraft[], translate: Translate) {
  if (items.length === 0) return translate("Add at least one contract review line.", "أضف بندًا واحدًا على الأقل.");

  const materialCodes = new Set<string>();

  for (const [index, item] of items.entries()) {
    const line = index + 1;

    if (item.unitPrice !== "" && !(Number(item.unitPrice) > 0)) {
      return translate(
        `Line ${line}: unit price must be greater than 0 when entered.`,
        `البند ${line}: يجب أن يكون سعر الوحدة أكبر من 0 عند إدخاله.`,
      );
    }

    if (isMaterialDraft(item)) {
      const isSupplied = isSuppliedProductDraft(item);
      if (!item.materialCode) {
        return isSupplied
          ? translate(`Line ${line}: choose a supplied product.`, `البند ${line}: اختر منتجًا موّردًا.`)
          : translate(`Line ${line}: choose materials and spare parts.`, `البند ${line}: اختر مواد وقطع غيار.`);
      }
      if (!item.unitOfMeasurementSelected) {
        return translate(`Line ${line}: choose a unit.`, `البند ${line}: اختر وحدة.`);
      }
      if (item.quantity === "" || !(Number(item.quantity) > 0)) {
        return translate(`Line ${line}: enter a quantity greater than 0.`, `البند ${line}: أدخل كمية أكبر من 0.`);
      }
      if (materialCodes.has(item.materialCode)) {
        return isSupplied
          ? translate(
              `Line ${line}: supplied product ${item.materialCode} is repeated.`,
              `البند ${line}: المنتج الموّرد ${item.materialCode} مكرر.`,
            )
          : translate(
              `Line ${line}: materials and spare parts ${item.materialCode} is repeated.`,
              `البند ${line}: مواد وقطع غيار ${item.materialCode} مكررة.`,
            );
      }
      materialCodes.add(item.materialCode);
      continue;
    }

    if (!item.productCode) return translate(`Line ${line}: choose a product.`, `البند ${line}: اختر منتجًا.`);
    if (item.dimensions.length === 0) {
      return translate(`Line ${line}: this product has no dimensions.`, `البند ${line}: هذا المنتج بلا مقاسات.`);
    }
    if (!item.productDimensionId) return translate(`Line ${line}: choose a dimension.`, `البند ${line}: اختر مقاسًا.`);
    if (item.quantity === "" || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
      return translate(`Line ${line}: enter a quantity of at least 1.`, `البند ${line}: أدخل كمية لا تقل عن 1.`);
    }
    const minQuantity = minProductQuantity(item);
    if (Number(item.quantity) < minQuantity) {
      return translate(
        `Line ${line}: quantity cannot go below the ${minQuantity} units already used in a later workflow.`,
        `البند ${line}: لا يمكن أن تقل الكمية عن ${minQuantity} وحدة مستخدمة في إجراء لاحق.`,
      );
    }
    if (item.units.length !== Number(item.quantity)) {
      return translate(
        `Line ${line}: product units must match the quantity.`,
        `البند ${line}: يجب أن يطابق عدد وحدات المنتج الكمية.`,
      );
    }
  }

  return null;
}

export function validateUnitsStep(items: ItemDraft[], translate: Translate) {
  const productLines = productItems(items);
  if (productLines.length === 0) return null;

  const serials = new Set<string>();
  const supplierSerials = new Set<string>();

  for (const [index, item] of productLines.entries()) {
    const line = index + 1;
    const imported = isImportedSource(item.sourceType);

    for (const [unitIndex, unit] of item.units.entries()) {
      const serial = unit.serialNumber.trim();
      const place = translate(`Line ${line}, unit ${unitIndex + 1}`, `البند ${line}، الوحدة ${unitIndex + 1}`);
      if (!SERIAL_PATTERN.test(serial)) {
        return translate(
          `${place}: serial number must be exactly 12 digits.`,
          `${place}: يجب أن يتكون الرقم التسلسلي من 12 رقمًا بالضبط.`,
        );
      }
      if (serials.has(serial)) {
        return translate(`${place}: serial number ${serial} is repeated.`, `${place}: الرقم التسلسلي ${serial} مكرر.`);
      }
      serials.add(serial);

      const supplierSerial = unit.supplierSerialNumber.trim();
      if (imported && !supplierSerial) {
        return translate(`${place}: supplier serial number is required.`, `${place}: الرقم التسلسلي للمورد مطلوب.`);
      }
      if (imported && supplierSerial) {
        if (supplierSerials.has(supplierSerial)) {
          return translate(
            `${place}: supplier serial number ${supplierSerial} is repeated.`,
            `${place}: الرقم التسلسلي للمورد ${supplierSerial} مكرر.`,
          );
        }
        supplierSerials.add(supplierSerial);
      }
    }
  }

  return null;
}

/** Highest step index the user may open: 0 until the previous step's data is complete. */
export function getMaxReachableLegacyStep(input: Parameters<typeof validateContractStep>[0], items: ItemDraft[]) {
  const silent: Translate = () => "";
  if (validateContractStep(input, silent) !== null) return 0;
  if (validateItemsStep(items, silent) !== null) return 1;
  if (productItems(items).length > 0 && validateUnitsStep(items, silent) !== null) return 2;
  return 3;
}

type LegacyContractDtoInput = {
  customerId: string;
  legacyNumber: string;
  legacyWorkOrderNumber: string;
  createdAt: string;
  startedAt: string;
  deliveryTime: string;
  items: ItemDraft[];
};

function legacyContractHeader(input: LegacyContractDtoInput) {
  return {
    customerId: input.customerId,
    legacyNumber: input.legacyNumber.trim(),
    legacyWorkOrderNumber: input.legacyWorkOrderNumber.trim(),
    createdAt: dateOnlyToTwoPmIso(input.createdAt)!,
    startedAt: dateOnlyToTwoPmIso(input.startedAt)!,
    deliveryTime: dateOnlyToTwoPmIso(input.deliveryTime)!,
  };
}

function toCreateItemDto(item: ItemDraft): CreateLegacyContractItemDto {
  if (isMaterialDraft(item)) {
    return {
      itemType: LINE_ITEM_TYPES.MATERIAL,
      materialCode: item.materialCode!,
      unitOfMeasurementSelected: item.unitOfMeasurementSelected!,
      title: item.title.trim() || null,
      unitPrice: item.unitPrice === "" ? null : Number(item.unitPrice),
      quantity: Number(item.quantity),
      notes: item.notes.trim() || null,
    };
  }

  return {
    itemType: LINE_ITEM_TYPES.PRODUCT,
    productDimensionId: item.productDimensionId!,
    title: item.title.trim() || null,
    unitPrice: item.unitPrice === "" ? null : Number(item.unitPrice),
    quantity: Number(item.quantity),
    notes: item.notes.trim() || null,
    units: item.units.map((unit) => ({
      serialNumber: unit.serialNumber.trim(),
      supplierSerialNumber: isImportedSource(item.sourceType) ? unit.supplierSerialNumber.trim() || null : null,
      productionFinishedAt: dateOnlyToTwoPmIso(unit.productionFinishedAt),
    })),
  };
}

export function toUpdateItemDto(item: ItemDraft): UpdateLegacyContractItemDto {
  const base = toCreateItemDto(item);
  if (base.itemType === LINE_ITEM_TYPES.MATERIAL) {
    return {
      ...base,
      ...(item.id ? { id: item.id } : {}),
    };
  }

  return {
    ...base,
    ...(item.id ? { id: item.id } : {}),
    units: item.units.map((unit) => ({
      ...(unit.id ? { id: unit.id } : {}),
      serialNumber: unit.serialNumber.trim(),
      supplierSerialNumber: isImportedSource(item.sourceType) ? unit.supplierSerialNumber.trim() || null : null,
      productionFinishedAt: dateOnlyToTwoPmIso(unit.productionFinishedAt),
    })),
  };
}

export function toUpdateLineDto(item: ItemDraft): UpdateLegacyContractLineDto {
  const dto = toUpdateItemDto(item);
  if (dto.itemType === LINE_ITEM_TYPES.MATERIAL) {
    const { id: _id, ...line } = dto;
    return line;
  }
  const { id: _id, ...line } = dto;
  return line;
}

export function buildLegacyContractDto(input: LegacyContractDtoInput): CreateLegacyContractDto {
  return {
    ...legacyContractHeader(input),
    items: input.items.map(toCreateItemDto),
  };
}

export function buildUpdateLegacyContractDto(input: LegacyContractDtoInput): UpdateLegacyContractDto {
  return {
    ...legacyContractHeader(input),
    items: input.items.map(toUpdateItemDto),
  };
}

export function legacyFormSnapshot(input: {
  customerId: string | null;
  legacyNumber: string;
  legacyWorkOrderNumber: string;
  createdAt: string | null;
  startedAt: string | null;
  deliveryTime: string | null;
  items: ItemDraft[];
}) {
  return JSON.stringify({
    customerId: input.customerId,
    legacyNumber: input.legacyNumber.trim(),
    legacyWorkOrderNumber: input.legacyWorkOrderNumber.trim(),
    createdAt: input.createdAt,
    startedAt: input.startedAt,
    deliveryTime: input.deliveryTime,
    items: input.items.map((item) => ({
      id: item.id ?? null,
      lineKind: item.lineKind,
      itemType: item.itemType,
      productCode: item.productCode,
      productDimensionId: item.productDimensionId,
      materialCode: item.materialCode,
      unitOfMeasurementSelected: item.unitOfMeasurementSelected,
      title: item.title.trim(),
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      notes: item.notes.trim(),
      units: item.units.map((unit) => ({
        id: unit.id ?? null,
        serialNumber: unit.serialNumber.trim(),
        supplierSerialNumber: unit.supplierSerialNumber.trim(),
        productionFinishedAt: unit.productionFinishedAt,
      })),
    })),
  });
}

export function toLegacyFormInitial(
  contract: ContractDetailed,
  productsByCode: Map<string, { title: string; sourceType: ProductSourceType; dimensions: ProductDimension[] }>,
  materialsByCode: Map<string, { unitConversions: MaterialUnitConversionSummary[] }> = new Map(),
): LegacyFormInitial {
  const activeItems = contract.items.filter((item) => !item.cancelledAt);
  return {
    customerId: contract.customer.id,
    customerName: contract.customer.name,
    customerCode: contract.customer.code,
    legacyNumber: contract.legacyNumber ?? "",
    legacyWorkOrderNumber: contract.legacyWorkOrderNumber ?? "",
    createdAt: toDatePickerValue(contract.createdAt),
    startedAt: contract.startedAt ? toDatePickerValue(contract.startedAt) : null,
    deliveryTime: contract.deliveryTime ? toDatePickerValue(contract.deliveryTime) : null,
    items:
      activeItems.length > 0
        ? activeItems.map((item) => toItemDraftFromContract(item, productsByCode, materialsByCode))
        : [createEmptyItem()],
  };
}

export function toItemDraftFromContract(
  item: ContractItem,
  productsByCode: Map<string, { title: string; sourceType: ProductSourceType; dimensions: ProductDimension[] }>,
  materialsByCode: Map<string, { unitConversions: MaterialUnitConversionSummary[] }>,
): ItemDraft {
  if (item.itemType === LINE_ITEM_TYPES.MATERIAL) {
    const lineKind = getSalesLineKind(item.itemType, item.material.materialType);
    return {
      key: item.id,
      id: item.id,
      lineKind,
      itemType: LINE_ITEM_TYPES.MATERIAL,
      productCode: null,
      productTitle: "",
      sourceType: null,
      dimensions: [],
      productDimensionId: null,
      materialCode: item.materialCode,
      materialTitle: item.material.title,
      materialBaseUnit: item.material.unitOfMeasurement,
      materialUnitConversions: materialsByCode.get(item.materialCode)?.unitConversions ?? [],
      unitOfMeasurementSelected: item.unitOfMeasurementSelected,
      title: item.title ?? "",
      unitPrice: item.unitPrice ?? "",
      quantity: item.quantity,
      notes: item.notes ?? "",
      units: [],
      isInUse: item.isInUse,
    };
  }

  const product = productsByCode.get(item.productCode);
  const dimensions = [...(product?.dimensions ?? [])];
  if (!dimensions.some((dimension) => dimension.id === item.productDimension.id)) {
    dimensions.push({
      id: item.productDimension.id,
      productCode: item.productCode,
      length: item.productDimension.length,
      depth: item.productDimension.depth,
      diameter: item.productDimension.diameter,
      height: item.productDimension.height,
      isStandard: false,
      bomStatus: PRODUCT_BOM_STATUSES.DRAFT,
      notes: null,
      createdAt: new Date(),
      createdBy: "",
    });
  }

  const units = item.productUnits.filter((unit) => !unit.cancelledAt);
  return {
    key: item.id,
    id: item.id,
    lineKind: SALES_LINE_KINDS.PRODUCT,
    itemType: LINE_ITEM_TYPES.PRODUCT,
    productCode: item.productCode,
    productTitle: product?.title ?? item.product.title,
    sourceType: product?.sourceType ?? null,
    dimensions,
    productDimensionId: item.productDimension.id,
    materialCode: null,
    materialTitle: "",
    materialBaseUnit: null,
    materialUnitConversions: [],
    unitOfMeasurementSelected: null,
    title: item.title ?? "",
    unitPrice: item.unitPrice ?? "",
    quantity: item.quantity,
    notes: item.notes ?? "",
    units:
      units.length > 0
        ? units.map((unit) => ({
            key: unit.id,
            id: unit.id,
            serialNumber: unit.serialNumber,
            supplierSerialNumber: unit.supplierSerialNumber ?? "",
            productionFinishedAt: unit.productionFinishedAt ? toDatePickerValue(unit.productionFinishedAt) : null,
            isInUse: unit.isInUse,
          }))
        : unitsForQuantity([], item.quantity),
    isInUse: item.isInUse,
  };
}
