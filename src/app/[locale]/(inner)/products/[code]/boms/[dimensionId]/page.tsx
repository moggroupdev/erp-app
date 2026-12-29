"use client";

import ProtectedLink from "@/components/ui/protected-link";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDisclosure } from "@mantine/hooks";
import { toast } from "sonner";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useProductCategories from "@/hooks/reference/use-product-categories";
import bomsApi from "@/lib/api/boms";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { getProductSourceTypeLabel } from "@/lib/constants/enums/product-source-types";
import {
  getProductBomStatusBadgeColor,
  getProductBomStatusLabel,
  getReadyBomDemotionWarning,
  PRODUCT_BOM_STATUSES,
} from "@/lib/constants/enums/product-bom-status";
import { formatDimensionLabel, formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import { getMaterialUnitLabel } from "@/lib/constants/enums/material-units";
import { getMmSourcingTypeLabel, isPurchasedMmSourcing } from "@/lib/constants/enums/mm-sourcing-types";
import {
  compareProductionSubDepartments,
  getProductionSubDepartmentLabel,
} from "@/lib/constants/enums/production-sub-departments";
import {
  getBomDisplayTotals,
  getFirstNonZeroItemCostingMethod,
  getFirstNonZeroManufacturingCostingMethod,
  getFlattenedMaterialRows,
  getFlattenedRowLineCost,
  getManufacturingCostRows,
  getManufacturingRowCost,
  getManufacturingUnitCost,
  getMaterialCostPrice,
  getQuantityComparisonManufacturingRows,
  getQuantityComparisonMaterialRows,
  getRowCostingMethod,
  getRowManufacturingCostingMethod,
  type FlattenedBomRow,
  type ManufacturingCostRow,
  UNCATEGORIZED_ID,
} from "@/lib/helpers/bom-display";
import {
  COSTING_METHODS,
  COSTING_METHOD_LABELS_LIST,
  getCostingMethodLabel,
  isValidCostingMethod,
  type CostingMethod,
  type ItemCostingMethod,
} from "@/lib/constants/enums/derived/costing-methods";
import {
  MANUFACTURING_COSTING_METHODS,
  type ManufacturingCostingMethod,
} from "@/lib/constants/enums/derived/manufacturing-costing-methods";
import { formatMoney } from "@/lib/helpers/format-money";
import { formatEnteredQuantityForDisplay, formatQuantity } from "@/lib/helpers/format-quantity";
import type { BomItemWithMaterial } from "@/types/bom";
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Divider,
  Menu,
  Radio,
  SegmentedControl,
  Table,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  Calculator,
  Copy,
  EllipsisVertical,
  Factory,
  Layers,
  Pencil,
  Plus,
  Printer,
  Replace,
  ListChecks,
  Trash2,
  Wallet,
} from "lucide-react";
import { useUser } from "@/contexts/user/hook";
import PermissionGuard from "@/components/guards/permission";
import LayoutBox from "@/components/ui/layout-box";
import UnitToggle from "@/components/ui/unit-toggle";
import RefetchButton from "@/components/ui/refetch-button";
import ActionsMenu from "@/components/ui/actions-menu";
import PrintDocument from "@/components/ui/print-document";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import EntityDetails, { EmptyValue, type DetailRow } from "@/components/ui/entity-details";
import BomItemModal from "@/components/global/data-modals/bom-item-modal";
import SetBomStatusModal from "@/components/global/data-modals/set-bom-status-modal";
import BomPrintDocument from "@/components/documents/bom/bom-print-document";
import BomNoCostPrintDocument from "@/components/documents/bom/bom-no-cost-print-document";
import BomZeroPricePrintDocument from "@/components/documents/bom/bom-zero-price-print-document";
import BomAllCostingPrintDocument from "@/components/documents/bom/bom-all-costing-print-document";
import BomQuantityComparisonPrintDocument from "@/components/documents/bom/bom-quantity-comparison-print-document";
import DeleteModal from "@/components/ui/delete-modal";
import Modal from "@/components/ui/modal";
import DataSelect from "@/components/ui/data-select";
import CopyButton from "@/components/ui/copy-button";
import BomItemUnitPrice from "./components/bom-item-unit-price";
import BulkZeroCostingModal from "./components/bulk-zero-costing-modal";
import BulkZeroManufacturingCostModal from "./components/bulk-zero-manufacturing-cost-modal";
import CopyBomModal from "./components/copy-bom-modal";
import ManufacturingUnitCost from "./components/manufacturing-unit-cost";
import ZeroPriceAlert from "./components/zero-price-alert";
import type { QuantityDisplayMode } from "@/lib/helpers/bom-display";

const PAGE_TITLE = { en: "Bill of Materials", ar: "قائمة المواد" };
const DELETE_ALL_CONFIRM_PHRASE = "DELETE";

type DepartmentBreakdown = {
  departmentId: string;
  title: string;
  itemCount: number;
  totalCost: number;
  sharePercent: number;
  items: FlattenedBomRow[];
};

type BomPrintVariant = "full" | "no-cost" | "zero-price" | "all-costing" | "quantity-comparison";

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const { code, dimensionId } = useParams<{ code: string; dimensionId: string }>();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const { helpers: productCategoryHelpers } = useProductCategories();

  const canAddBom = !!user && (user.isAdmin || user.role.permissions.includes(PERMISSIONS.ADD_PRODUCT_BOM));
  const canReadProducts = !!user && (user.isAdmin || user.role.permissions.includes(PERMISSIONS.READ_PRODUCTS));
  const canUpdateBom = !!user && (user.isAdmin || user.role.permissions.includes(PERMISSIONS.UPDATE_PRODUCT_BOM));
  const canManageBom = canAddBom || canUpdateBom;
  const canSetBomStatus =
    !!user && (user.isAdmin || user.role.permissions.includes(PERMISSIONS.SET_PRODUCT_BOM_STATUS));
  const canReadPricingFactor =
    !!user &&
    (user.isAdmin ||
      user.role.permissions.includes(PERMISSIONS.READ_PRODUCT_PRICING_FACTOR) ||
      user.role.permissions.includes(PERMISSIONS.SET_PRODUCT_PRICING_FACTOR));

  const bomQuery = useQuery({
    queryKey: queryKeys.boms.detail(dimensionId),
    queryFn: ({ signal }) => bomsApi.getByDimension({ privateRequest, dimensionId, signal }),
    staleTime: staleTimes.boms,
  });

  const bom = bomQuery.data || null;
  const loading = bomQuery.isFetching;
  const errorMessage = bomQuery.error ? getErrorMessage(locale, bomQuery.error) : "";

  useDocumentTitle(`${bom?.product.title || translate(PAGE_TITLE.en, PAGE_TITLE.ar)} | ${translate("BOM", "قائمة المواد")}`);

  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [copyBomOpened, { open: openCopyBom, close: closeCopyBom }] = useDisclosure(false);
  const [deleteAllOpened, { open: openDeleteAll, close: closeDeleteAll }] = useDisclosure(false);
  const [setStatusOpened, { open: openSetStatus, close: closeSetStatus }] = useDisclosure(false);
  const [bulkZeroCostingOpened, { open: openBulkZeroCosting, close: closeBulkZeroCosting }] = useDisclosure(false);
  const [bulkZeroManufacturingCostOpened, { open: openBulkZeroManufacturingCost, close: closeBulkZeroManufacturingCost }] =
    useDisclosure(false);
  const [quantityModeOpened, { open: openQuantityModeModal, close: closeQuantityModeModal }] = useDisclosure(false);
  const [departmentPrintOpened, { open: openDepartmentPrintModal, close: closeDepartmentPrintModal }] = useDisclosure(false);
  const [quantityMode, setQuantityMode] = useState<QuantityDisplayMode>("required");
  const [itemToUpdate, setItemToUpdate] = useState<BomItemWithMaterial | null>(null);
  const [itemToDelete, setItemToDelete] = useState<BomItemWithMaterial | null>(null);
  const [deleteAllConfirmText, setDeleteAllConfirmText] = useState("");
  const [costingMethod, setCostingMethod] = useState<CostingMethod>(COSTING_METHODS.LAST_PURCHASE_PRICE);
  const [itemCostingOverrides, setItemCostingOverrides] = useState<Record<string, ItemCostingMethod>>({});
  const [manufacturingCostingOverrides, setManufacturingCostingOverrides] = useState<
    Record<string, ManufacturingCostingMethod>
  >({});
  const [quickFixResult, setQuickFixResult] = useState<{ updatedCount: number } | null>(null);
  const [zeroPriceAlertDismissed, setZeroPriceAlertDismissed] = useState(false);
  const [printVariant, setPrintVariant] = useState<BomPrintVariant>("full");
  const [printDepartmentId, setPrintDepartmentId] = useState<string | null>(null);
  const [departmentPrintDepartmentId, setDepartmentPrintDepartmentId] = useState<string | null>(null);
  const [departmentPrintIncludePrices, setDepartmentPrintIncludePrices] = useState(true);
  const printHandlerRef = useRef<(() => void) | null>(null);

  const triggerPrint = useCallback(async (variant: BomPrintVariant, departmentId: string | null = null) => {
    setPrintVariant(variant);
    setPrintDepartmentId(departmentId);
    await new Promise((resolve) => setTimeout(resolve, 0));
    printHandlerRef.current?.();
  }, []);

  const deleteMutation = useMutation({
    mutationFn: (itemId: string) => bomsApi.deleteItem({ privateRequest, itemId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.boms.detail(dimensionId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success(translate("BOM item deleted successfully.", "تم حذف بند قائمة المواد بنجاح."));
      setItemToDelete(null);
    },
  });

  const deleteAllMutation = useMutation({
    mutationFn: () => bomsApi.deleteAll({ privateRequest, dimensionId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.boms.detail(dimensionId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success(translate("All BOM items deleted successfully.", "تم حذف جميع بنود قائمة المواد بنجاح."));
      handleCloseDeleteAll();
    },
  });

  const deleteError = deleteMutation.error ? getErrorMessage(locale, deleteMutation.error) : "";
  const deleteAllError = deleteAllMutation.error ? getErrorMessage(locale, deleteAllMutation.error) : "";
  const canConfirmDeleteAll = deleteAllConfirmText.trim() === DELETE_ALL_CONFIRM_PHRASE;

  function handleOpenDeleteAll() {
    deleteAllMutation.reset();
    setDeleteAllConfirmText("");
    openDeleteAll();
  }

  function handleCloseDeleteAll() {
    closeDeleteAll();
    setDeleteAllConfirmText("");
    deleteAllMutation.reset();
  }

  function handleCostingMethodChange(value: string) {
    if (!isValidCostingMethod(value)) return;
    setCostingMethod(value);
    resetZeroPriceAlert();
  }

  function handleItemCostingMethodChange(rowId: string, method: ItemCostingMethod) {
    resetZeroPriceAlert();
    setItemCostingOverrides((prev) => {
      if (method === costingMethod) {
        if (!(rowId in prev)) return prev;
        const next = { ...prev };
        delete next[rowId];
        return next;
      }
      return { ...prev, [rowId]: method };
    });
  }

  function handleManufacturingCostingMethodChange(rowId: string, method: ManufacturingCostingMethod) {
    resetZeroPriceAlert();
    setManufacturingCostingOverrides((prev) => {
      if (method === MANUFACTURING_COSTING_METHODS.LAST_OUTSOURCING_COST) {
        if (!(rowId in prev)) return prev;
        const next = { ...prev };
        delete next[rowId];
        return next;
      }
      return { ...prev, [rowId]: method };
    });
  }

  function handleOpenAppendModal() {
    setItemToUpdate(null);
    openModal();
  }

  function handleOpenUpdateModal(item: BomItemWithMaterial) {
    setItemToUpdate(item);
    openModal();
  }

  const bomItems = bom?.standardBoms ?? [];
  const hasBom = bomItems.length > 0;

  const materialRows = useMemo(() => getFlattenedMaterialRows(bomItems, quantityMode), [bomItems, quantityMode]);
  const manufacturingRows = useMemo(() => {
    const rows = getManufacturingCostRows(bomItems, quantityMode);

    return [...rows].sort(
      (a, b) =>
        compareProductionSubDepartments(a.productionSubDepartment, b.productionSubDepartment) ||
        a.materialTitle.localeCompare(b.materialTitle, locale) ||
        a.materialCode.localeCompare(b.materialCode, locale),
    );
  }, [bomItems, locale, quantityMode]);

  const totals = useMemo(() => {
    return getBomDisplayTotals({
      materialRows,
      manufacturingRows,
      pricingFactor: bom?.product.pricingFactor,
      costingMethod,
      itemCostingOverrides,
      manufacturingCostingOverrides,
    });
  }, [
    materialRows,
    manufacturingRows,
    bom?.product.pricingFactor,
    costingMethod,
    itemCostingOverrides,
    manufacturingCostingOverrides,
  ]);

  const zeroPriceDepartmentBreakdown = useMemo((): Omit<DepartmentBreakdown, "totalCost" | "sharePercent">[] => {
    const uncategorizedTitle = translate("Uncategorized", "غير مصنف");
    const groups = new Map<string, Omit<DepartmentBreakdown, "totalCost" | "sharePercent">>();

    for (const item of materialRows) {
      if (getMaterialCostPrice(item.material, costingMethod) !== 0) continue;

      const department = item.productionSubDepartment;
      const departmentId = department ?? UNCATEGORIZED_ID;
      const title = department ? getProductionSubDepartmentLabel(department, locale) : uncategorizedTitle;

      const existing = groups.get(departmentId);
      if (existing) {
        existing.itemCount += 1;
        existing.items.push(item);
      } else {
        groups.set(departmentId, {
          departmentId,
          title,
          itemCount: 1,
          items: [item],
        });
      }
    }

    const rows = Array.from(groups.values()).map((group) => ({
      ...group,
      items: [...group.items].sort(
        (a, b) =>
          a.material.title.localeCompare(b.material.title, locale) || a.material.code.localeCompare(b.material.code, locale),
      ),
    }));

    rows.sort((a, b) => compareProductionSubDepartments(a.departmentId, b.departmentId));
    return rows;
  }, [materialRows, translate, locale, costingMethod]);

  const zeroPriceItemCount = useMemo(
    () => zeroPriceDepartmentBreakdown.reduce((sum, group) => sum + group.itemCount, 0),
    [zeroPriceDepartmentBreakdown],
  );

  const zeroEffectivePriceItems = useMemo(() => {
    return materialRows.filter((item) => {
      const effectiveMethod = getRowCostingMethod(item.id, costingMethod, itemCostingOverrides);
      return getMaterialCostPrice(item.material, effectiveMethod) === 0;
    });
  }, [materialRows, costingMethod, itemCostingOverrides]);

  const zeroEffectiveManufacturingCostItems = useMemo(() => {
    return manufacturingRows.filter((row) => {
      if (!row.isExternallyManufactured) return false;
      const effectiveMethod = getRowManufacturingCostingMethod(row.id, manufacturingCostingOverrides);
      return getManufacturingUnitCost(row, effectiveMethod) === 0;
    });
  }, [manufacturingRows, manufacturingCostingOverrides]);

  const canQuickFixZeroPrices = useMemo(() => {
    return (
      zeroEffectivePriceItems.some((item) => getFirstNonZeroItemCostingMethod(item.material) !== null) ||
      zeroEffectiveManufacturingCostItems.some((row) => getFirstNonZeroManufacturingCostingMethod(row) !== null)
    );
  }, [zeroEffectivePriceItems, zeroEffectiveManufacturingCostItems]);

  function resetZeroPriceAlert() {
    setQuickFixResult(null);
    setZeroPriceAlertDismissed(false);
  }

  function handleDismissZeroPriceAlert() {
    setZeroPriceAlertDismissed(true);
    setQuickFixResult(null);
  }

  function handleBulkZeroManufacturingCostApply(method: ManufacturingCostingMethod) {
    const nextOverrides = { ...manufacturingCostingOverrides };
    let updatedCount = 0;
    let skippedCount = 0;

    for (const item of zeroEffectiveManufacturingCostItems) {
      const methodCost = getManufacturingUnitCost(item, method);
      if (methodCost === 0) {
        skippedCount += 1;
        continue;
      }

      if (method === MANUFACTURING_COSTING_METHODS.LAST_OUTSOURCING_COST) {
        delete nextOverrides[item.id];
      } else {
        nextOverrides[item.id] = method;
      }
      updatedCount += 1;
    }

    setManufacturingCostingOverrides(nextOverrides);

    if (updatedCount > 0 && skippedCount > 0) {
      toast.success(
        translate(
          `Updated manufacturing cost for ${updatedCount} items. Skipped ${skippedCount} with no cost for the selected source.`,
          `تم تحديث تكلفة التصنيع لـ ${updatedCount} بند. تم تخطي ${skippedCount} لعدم وجود تكلفة للمصدر المحدد.`,
        ),
      );
    } else if (updatedCount > 0) {
      toast.success(
        translate(
          `Updated manufacturing cost for ${updatedCount} zero-cost items.`,
          `تم تحديث تكلفة التصنيع لـ ${updatedCount} بند بدون تكلفة.`,
        ),
      );
    } else {
      toast.message(
        translate(
          "No items were updated for the selected manufacturing cost source.",
          "لم يتم تحديث أي بنود لمصدر تكلفة التصنيع المحدد.",
        ),
      );
    }
  }

  function handleBulkZeroCostingApply(method: ItemCostingMethod) {
    const nextOverrides = { ...itemCostingOverrides };
    let updatedCount = 0;
    let skippedCount = 0;

    for (const item of zeroEffectivePriceItems) {
      const methodPrice = getMaterialCostPrice(item.material, method);
      if (methodPrice === 0) {
        skippedCount += 1;
        continue;
      }

      if (method === costingMethod) {
        delete nextOverrides[item.id];
      } else {
        nextOverrides[item.id] = method;
      }
      updatedCount += 1;
    }

    setItemCostingOverrides(nextOverrides);

    if (updatedCount > 0 && skippedCount > 0) {
      toast.success(
        translate(
          `Updated costing for ${updatedCount} items. Skipped ${skippedCount} with no price for the selected method.`,
          `تم تحديث أساس التكلفة لـ ${updatedCount} بند. تم تخطي ${skippedCount} لعدم وجود سعر للأساس المحدد.`,
        ),
      );
    } else if (updatedCount > 0) {
      toast.success(
        translate(
          `Updated costing for ${updatedCount} zero-price items.`,
          `تم تحديث أساس التكلفة لـ ${updatedCount} بند بدون سعر.`,
        ),
      );
    } else {
      toast.message(
        translate("No items were updated for the selected costing method.", "لم يتم تحديث أي بنود لأساس التكلفة المحدد."),
      );
    }
  }

  function handleQuickFixZeroPrices() {
    const nextItemOverrides = { ...itemCostingOverrides };
    const nextManufacturingOverrides = { ...manufacturingCostingOverrides };
    let updatedCount = 0;
    let remainingCount = 0;

    for (const item of zeroEffectivePriceItems) {
      const method = getFirstNonZeroItemCostingMethod(item.material);
      if (!method) {
        remainingCount += 1;
        continue;
      }

      if (method === costingMethod) {
        delete nextItemOverrides[item.id];
      } else {
        nextItemOverrides[item.id] = method;
      }
      updatedCount += 1;
    }

    for (const row of zeroEffectiveManufacturingCostItems) {
      const method = getFirstNonZeroManufacturingCostingMethod(row);
      if (!method) {
        remainingCount += 1;
        continue;
      }

      if (method === MANUFACTURING_COSTING_METHODS.LAST_OUTSOURCING_COST) {
        delete nextManufacturingOverrides[row.id];
      } else {
        nextManufacturingOverrides[row.id] = method;
      }
      updatedCount += 1;
    }

    setItemCostingOverrides(nextItemOverrides);
    setManufacturingCostingOverrides(nextManufacturingOverrides);
    setQuickFixResult(updatedCount > 0 ? { updatedCount } : null);

    if (remainingCount === 0) {
      toast.success(
        translate(
          `Updated ${updatedCount} items. All unit prices and manufacturing costs are now non-zero.`,
          `تم تحديث ${updatedCount} بند. كل أسعار الوحدات وتكاليف التصنيع لم تعد صفرية.`,
        ),
      );
    } else if (updatedCount > 0) {
      toast.message(
        translate(
          `Updated ${updatedCount} items. ${remainingCount} still have no price in any source.`,
          `تم تحديث ${updatedCount} بند. لا يزال ${remainingCount} بلا سعر في أي مصدر.`,
        ),
      );
    } else {
      toast.message(
        translate(
          `${remainingCount} items still have no price in any source.`,
          `لا يزال ${remainingCount} بند بلا سعر في أي مصدر.`,
        ),
      );
    }
  }

  const departmentBreakdown = useMemo((): DepartmentBreakdown[] => {
    const uncategorizedTitle = translate("Uncategorized", "غير مصنف");
    const groups = new Map<string, DepartmentBreakdown>();

    for (const item of materialRows) {
      const department = item.productionSubDepartment;
      const departmentId = department ?? UNCATEGORIZED_ID;
      const title = department ? getProductionSubDepartmentLabel(department, locale) : uncategorizedTitle;
      const rowMethod = getRowCostingMethod(item.id, costingMethod, itemCostingOverrides);
      const lineCost = getFlattenedRowLineCost(item, rowMethod);

      const existing = groups.get(departmentId);
      if (existing) {
        existing.itemCount += 1;
        existing.totalCost += lineCost;
        existing.items.push(item);
      } else {
        groups.set(departmentId, {
          departmentId,
          title,
          itemCount: 1,
          totalCost: lineCost,
          sharePercent: 0,
          items: [item],
        });
      }
    }

    const totalCost = totals.totalMaterialCost;
    const rows = Array.from(groups.values()).map((group) => ({
      ...group,
      items: [...group.items].sort(
        (a, b) =>
          a.material.title.localeCompare(b.material.title, locale) || a.material.code.localeCompare(b.material.code, locale),
      ),
      sharePercent: totalCost > 0 ? (group.totalCost / totalCost) * 100 : 0,
    }));

    rows.sort((a, b) => compareProductionSubDepartments(a.departmentId, b.departmentId));
    return rows;
  }, [materialRows, totals.totalMaterialCost, translate, locale, costingMethod, itemCostingOverrides]);

  const comparisonMaterialRows = useMemo(() => getQuantityComparisonMaterialRows(bomItems), [bomItems]);
  const comparisonManufacturingRows = useMemo(() => {
    const rows = getQuantityComparisonManufacturingRows(bomItems);

    return [...rows].sort(
      (a, b) =>
        compareProductionSubDepartments(a.productionSubDepartment, b.productionSubDepartment) ||
        a.materialTitle.localeCompare(b.materialTitle, locale) ||
        a.materialCode.localeCompare(b.materialCode, locale),
    );
  }, [bomItems, locale]);

  const comparisonDepartmentBreakdown = useMemo(() => {
    const uncategorizedTitle = translate("Uncategorized", "غير مصنف");
    const groups = new Map<
      string,
      { departmentId: string; title: string; itemCount: number; items: typeof comparisonMaterialRows }
    >();

    for (const item of comparisonMaterialRows) {
      const department = item.productionSubDepartment;
      const departmentId = department ?? UNCATEGORIZED_ID;
      const title = department ? getProductionSubDepartmentLabel(department, locale) : uncategorizedTitle;

      const existing = groups.get(departmentId);
      if (existing) {
        existing.itemCount += 1;
        existing.items.push(item);
      } else {
        groups.set(departmentId, {
          departmentId,
          title,
          itemCount: 1,
          items: [item],
        });
      }
    }

    const rows = Array.from(groups.values()).map((group) => ({
      ...group,
      items: [...group.items].sort(
        (a, b) =>
          Number(a.noLongerUsed) - Number(b.noLongerUsed) ||
          a.material.title.localeCompare(b.material.title, locale) ||
          a.material.code.localeCompare(b.material.code, locale),
      ),
    }));

    rows.sort((a, b) => compareProductionSubDepartments(a.departmentId, b.departmentId));
    return rows;
  }, [comparisonMaterialRows, translate, locale]);

  const departmentPrintOptions = useMemo(() => {
    const uncategorizedTitle = translate("Uncategorized", "غير مصنف");
    const byId = new Map<string, string>();

    for (const group of departmentBreakdown) {
      byId.set(group.departmentId, group.title);
    }

    for (const row of manufacturingRows) {
      const departmentId = row.productionSubDepartment ?? UNCATEGORIZED_ID;
      if (byId.has(departmentId)) continue;
      byId.set(
        departmentId,
        row.productionSubDepartment
          ? getProductionSubDepartmentLabel(row.productionSubDepartment, locale)
          : uncategorizedTitle,
      );
    }

    return Array.from(byId.entries())
      .sort(([a], [b]) => compareProductionSubDepartments(a, b))
      .map(([value, label]) => ({ value, label }));
  }, [departmentBreakdown, manufacturingRows, translate, locale]);

  const printDepartmentBreakdown = useMemo(() => {
    if (!printDepartmentId) return departmentBreakdown;
    return departmentBreakdown.filter((group) => group.departmentId === printDepartmentId);
  }, [departmentBreakdown, printDepartmentId]);

  const printManufacturingRows = useMemo(() => {
    if (!printDepartmentId) return manufacturingRows;
    return manufacturingRows.filter((row) => (row.productionSubDepartment ?? UNCATEGORIZED_ID) === printDepartmentId);
  }, [manufacturingRows, printDepartmentId]);

  const printTotals = useMemo(() => {
    if (!printDepartmentId) return totals;
    return getBomDisplayTotals({
      materialRows: printDepartmentBreakdown.flatMap((group) => group.items),
      manufacturingRows: printManufacturingRows,
      pricingFactor: bom?.product.pricingFactor,
      costingMethod,
      itemCostingOverrides,
      manufacturingCostingOverrides,
    });
  }, [
    printDepartmentId,
    totals,
    printDepartmentBreakdown,
    printManufacturingRows,
    bom?.product.pricingFactor,
    costingMethod,
    itemCostingOverrides,
    manufacturingCostingOverrides,
  ]);

  const printDepartmentTitle = useMemo(() => {
    if (!printDepartmentId) return null;
    return departmentPrintOptions.find((option) => option.value === printDepartmentId)?.label ?? null;
  }, [printDepartmentId, departmentPrintOptions]);

  function handleOpenDepartmentPrint() {
    setDepartmentPrintIncludePrices(true);
    setDepartmentPrintDepartmentId(departmentPrintOptions.length === 1 ? departmentPrintOptions[0].value : null);
    openDepartmentPrintModal();
  }

  function handleCloseDepartmentPrint() {
    closeDepartmentPrintModal();
    setDepartmentPrintDepartmentId(null);
    setDepartmentPrintIncludePrices(true);
  }

  function handleConfirmDepartmentPrint() {
    if (!departmentPrintDepartmentId) return;
    void triggerPrint(departmentPrintIncludePrices ? "full" : "no-cost", departmentPrintDepartmentId);
    handleCloseDepartmentPrint();
  }

  const currency = translation.currency;

  const productSubCategory = bom ? productCategoryHelpers.getProductCategorySubById(bom.product.subCategoryId) : null;
  const productMainCategory = productSubCategory
    ? productCategoryHelpers.getProductCategoryMainById(productSubCategory.mainCategoryId)
    : null;

  const detailRows: DetailRow[] = bom
    ? [
        {
          key: translate("Product Code", "كود المنتج"),
          value: bom.product.code,
          mono: true,
          copyText: bom.product.code,
        },
        {
          key: translate("Dimension", "المقاس"),
          value: formatDimensionLabel(bom, translation.productDimensionUnit),
        },
        {
          key: translate("Standard dimension", "مقاس نمطي"),
          value: bom.isStandard ? (
            <Badge size="sm" variant="light" color="teal" radius="md">
              {translate("Standard", "نمطي")}
            </Badge>
          ) : (
            <EmptyValue />
          ),
        },
        {
          key: translate("BOM Status", "حالة قائمة المواد"),
          value: (
            <Badge size="sm" variant="light" color={getProductBomStatusBadgeColor(bom.bomStatus)} radius="md">
              {getProductBomStatusLabel(bom.bomStatus, locale)}
            </Badge>
          ),
        },
        {
          key: translate("Main Category", "الفئة الرئيسية"),
          value: productMainCategory?.title || <EmptyValue />,
        },
        {
          key: translate("Subcategory", "الفئة الفرعية"),
          value: productSubCategory?.title || <EmptyValue />,
        },
        {
          key: translate("Source Type", "نوع المصدر"),
          value: getProductSourceTypeLabel(bom.product.sourceType, locale),
        },
        ...(canReadPricingFactor && bom.product.pricingFactor != null
          ? [
              {
                key: translate("Pricing Factor", "معامل التسعير"),
                value: bom.product.pricingFactor,
              },
            ]
          : []),
        {
          key: translate("Notes", "ملاحظات"),
          value: bom.notes ? <span className="whitespace-pre-wrap">{bom.notes}</span> : <EmptyValue />,
        },
      ]
    : [];

  return (
    <LayoutBox
      header={{
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        backLink: true,
        sideElements: <RefetchButton isFetching={loading} onRefetch={() => bomQuery.refetch()} variant="light" />,
      }}
    >
      {loading ? (
        <LoadingSection message={translate("Loading BOM data", "جاري تحميل قائمة المواد")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("An error occurred while loading the BOM", "حدث خطأ أثناء تحميل قائمة المواد")}
          errorMessage={errorMessage}
          button={{ text: translate("Retry", "إعادة المحاولة"), onClick: () => bomQuery.refetch() }}
        />
      ) : (
        bom && (
          <>
            <EntityDetails title={bom.product.title} icon={Layers} rows={detailRows} />

            <SetBomStatusModal
              opened={setStatusOpened}
              onClose={closeSetStatus}
              dimensionId={dimensionId}
              currentStatus={bom.bomStatus}
            />

            {copyBomOpened ? (
              <CopyBomModal
                opened={copyBomOpened}
                onClose={closeCopyBom}
                targetDimensionId={dimensionId}
                targetProductCode={bom.product.code}
              />
            ) : null}

            {!hasBom ? (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-lg font-semibold text-gray-900">{translate("BOM Items", "بنود قائمة المواد")}</h4>
                  {(canAddBom || canSetBomStatus) && (
                    <ActionsMenu>
                      {canSetBomStatus && (
                        <Menu.Item leftSection={<ListChecks size={14} />} onClick={openSetStatus}>
                          {translate("Change BOM Status", "تغيير حالة قائمة المواد")}
                        </Menu.Item>
                      )}
                      {canAddBom && canSetBomStatus && <Menu.Divider />}
                      {canAddBom && (
                        <Menu.Item
                          component={Link}
                          href={getLocalizedHref(`/products/${code}/boms/${dimensionId}/create`)}
                          leftSection={<Plus size={14} />}
                        >
                          {translate("Create BOM", "إنشاء قائمة مواد")}
                        </Menu.Item>
                      )}
                      {canAddBom && canReadProducts && <Menu.Divider />}
                      {canAddBom && canReadProducts && (
                        <Menu.Item leftSection={<Copy size={14} />} onClick={openCopyBom}>
                          {translate("Copy from another BOM", "نسخ من قائمة مواد أخرى")}
                        </Menu.Item>
                      )}
                    </ActionsMenu>
                  )}
                </div>
                <EmptySection
                  message={translate("No BOM defined for this dimension yet.", "لا توجد قائمة مواد لهذا المقاس بعد.")}
                />
              </section>
            ) : (
              <section className="flex flex-col gap-4">
                <Divider variant="dashed" />

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-gray-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                      <Layers size={16} />
                    </div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-semibold text-gray-900">{translate("BOM Items", "بنود قائمة المواد")}</h4>
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                        {materialRows.length}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {quantityMode === "legacy" && (
                      <Badge size="sm" variant="light" color="ochre" radius="md">
                        {translate("Legacy Quantities Mode", "وضع الكميات القديمة")}
                      </Badge>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500">{translate("Costing", "أساس التكلفة")}</span>
                      <SegmentedControl
                        radius="md"
                        color="teal"
                        variant="light"
                        value={costingMethod}
                        onChange={handleCostingMethodChange}
                        data={COSTING_METHOD_LABELS_LIST.map((method) => ({
                          value: method.value,
                          label: translate(method.label.en, method.label.ar),
                        }))}
                      />
                    </div>

                    <ActionsMenu>
                      <Menu.Item
                        leftSection={<Printer size={14} />}
                        onClick={() => {
                          void triggerPrint("full");
                        }}
                      >
                        {translate("Print BOM", "طباعة قائمة المواد")}
                      </Menu.Item>
                      <Menu.Item
                        leftSection={<Printer size={14} />}
                        onClick={() => {
                          void triggerPrint("no-cost");
                        }}
                      >
                        {translate("Print BOM without Costs", "طباعة قائمة المواد بدون تكاليف")}
                      </Menu.Item>
                      <Menu.Item leftSection={<Printer size={14} />} onClick={handleOpenDepartmentPrint}>
                        {translate("Print Department BOM", "طباعة قائمة مواد قسم معين")}
                      </Menu.Item>
                      <Menu.Item
                        leftSection={<Printer size={14} />}
                        onClick={() => {
                          void triggerPrint("all-costing");
                        }}
                      >
                        {translate("Print BOM with All Costing Methods", "طباعة قائمة المواد بكل أسس التكلفة")}
                      </Menu.Item>
                      {zeroPriceItemCount > 0 && (
                        <Menu.Item
                          leftSection={<Printer size={14} />}
                          onClick={() => {
                            void triggerPrint("zero-price");
                          }}
                        >
                          {translate("Print Zero Price Items", "طباعة البنود التي بدون سعر")}
                        </Menu.Item>
                      )}
                      <Menu.Item
                        leftSection={<Printer size={14} />}
                        onClick={() => {
                          void triggerPrint("quantity-comparison");
                        }}
                      >
                        {translate("Print Quantity Comparison", "طباعة مقارنة الكميات")}
                      </Menu.Item>

                      <Menu.Divider />
                      <Menu.Item leftSection={<Calculator size={14} />} onClick={openQuantityModeModal}>
                        {translate("Quantity Display Settings", "إعدادات عرض الكميات")}
                      </Menu.Item>
                      {zeroEffectivePriceItems.length > 0 && (
                        <Menu.Item leftSection={<Replace size={14} />} onClick={openBulkZeroCosting}>
                          {translate("Update Zero Prices", "تحديث الأسعار الصفرية")}
                        </Menu.Item>
                      )}
                      {zeroEffectiveManufacturingCostItems.length > 0 && (
                        <Menu.Item leftSection={<Factory size={14} />} onClick={openBulkZeroManufacturingCost}>
                          {translate("Update Zero Manufacturing Costs", "تحديث تكاليف التصنيع الصفرية")}
                        </Menu.Item>
                      )}
                      {canSetBomStatus && (
                        <>
                          <Menu.Divider />
                          <Menu.Item leftSection={<ListChecks size={14} />} onClick={openSetStatus}>
                            {translate("Change BOM Status", "تغيير حالة قائمة المواد")}
                          </Menu.Item>
                        </>
                      )}
                      {canManageBom && <Menu.Divider />}
                      {canAddBom && (
                        <>
                          <Menu.Item leftSection={<Plus size={14} />} onClick={handleOpenAppendModal}>
                            {translate("Add BOM item", "إضافة بند لقائمة المواد")}
                          </Menu.Item>
                          <Menu.Item
                            component={Link}
                            href={getLocalizedHref(`/products/${code}/boms/${dimensionId}/create`)}
                            leftSection={<Plus size={14} />}
                          >
                            {translate("Create Department BOM", "إنشاء قائمة مواد لقسم")}
                          </Menu.Item>
                        </>
                      )}
                      {canAddBom && canUpdateBom && <Menu.Divider />}
                      {canUpdateBom && (
                        <Menu.Item leftSection={<Trash2 size={14} />} color="clay" onClick={handleOpenDeleteAll}>
                          {translate("Delete All BOM", "حذف كل قائمة المواد")}
                        </Menu.Item>
                      )}
                    </ActionsMenu>
                  </div>
                </div>

                {!zeroPriceAlertDismissed ? (
                  <ZeroPriceAlert
                    zeroMaterialCount={zeroEffectivePriceItems.length}
                    zeroManufacturingCount={zeroEffectiveManufacturingCostItems.length}
                    result={quickFixResult}
                    showQuickFixButton={canQuickFixZeroPrices}
                    onQuickFix={handleQuickFixZeroPrices}
                    onDismiss={handleDismissZeroPriceAlert}
                  />
                ) : null}

                <PrintDocument
                  title={
                    printVariant === "zero-price"
                      ? `${translate("Zero Unit Price Items", "بنود بدون سعر وحدة")} - ${bom.product.title} - ${formatDimensionLabelText(bom, translation.productDimensionUnit)}`
                      : printVariant === "no-cost"
                        ? `${translate("BOM without Costs", "قائمة المواد بدون تكاليف")}${printDepartmentTitle ? ` - ${printDepartmentTitle}` : ""} - ${bom.product.title} - ${formatDimensionLabelText(bom, translation.productDimensionUnit)}`
                        : printVariant === "all-costing"
                          ? `${translate("BOM All Costing Methods", "قائمة المواد بكل أسس التكلفة")} - ${bom.product.title} - ${formatDimensionLabelText(bom, translation.productDimensionUnit)}`
                          : printVariant === "quantity-comparison"
                            ? `${translate("BOM Quantity Comparison", "مقارنة كميات قائمة المواد")} - ${bom.product.title} - ${formatDimensionLabelText(bom, translation.productDimensionUnit)}`
                            : `${translate("BOM", "قائمة المواد")}${printDepartmentTitle ? ` - ${printDepartmentTitle}` : ""} - ${bom.product.title} - ${formatDimensionLabelText(bom, translation.productDimensionUnit)}`
                  }
                  renderTrigger={({ onClick }) => {
                    printHandlerRef.current = onClick;
                    return null;
                  }}
                  onBeforePrint={async () => {
                    await new Promise((resolve) => setTimeout(resolve, 0));
                  }}
                  paperWidth={printVariant === "all-costing" || printVariant === "quantity-comparison" ? 297 : 210}
                  paperHeight={printVariant === "all-costing" || printVariant === "quantity-comparison" ? 210 : 297}
                >
                  {printVariant === "full" ? (
                    <BomPrintDocument
                      bom={bom}
                      totals={printTotals}
                      departmentBreakdown={printDepartmentBreakdown}
                      manufacturingRows={printManufacturingRows}
                      mainCategoryTitle={productMainCategory?.title || null}
                      costingMethod={costingMethod}
                      itemCostingOverrides={itemCostingOverrides}
                      manufacturingCostingOverrides={manufacturingCostingOverrides}
                      quantityMode={quantityMode}
                      departmentTitle={printDepartmentTitle}
                      omitDepartmentSummary={!!printDepartmentId}
                    />
                  ) : printVariant === "no-cost" ? (
                    <BomNoCostPrintDocument
                      bom={bom}
                      departmentBreakdown={printDepartmentBreakdown}
                      manufacturingRows={printManufacturingRows}
                      mainCategoryTitle={productMainCategory?.title || null}
                      totalItemCount={printTotals.itemCount}
                      quantityMode={quantityMode}
                      departmentTitle={printDepartmentTitle}
                      omitDepartmentSummary={!!printDepartmentId}
                    />
                  ) : printVariant === "all-costing" ? (
                    <BomAllCostingPrintDocument
                      bom={bom}
                      departmentBreakdown={departmentBreakdown}
                      manufacturingRows={manufacturingRows}
                      mainCategoryTitle={productMainCategory?.title || null}
                      manufacturingItemCount={totals.manufacturingItemCount}
                      itemCount={totals.itemCount}
                      quantityMode={quantityMode}
                    />
                  ) : printVariant === "quantity-comparison" ? (
                    <BomQuantityComparisonPrintDocument
                      bom={bom}
                      departmentBreakdown={comparisonDepartmentBreakdown}
                      manufacturingRows={comparisonManufacturingRows}
                      mainCategoryTitle={productMainCategory?.title || null}
                      costingMethod={costingMethod}
                      itemCostingOverrides={itemCostingOverrides}
                      manufacturingCostingOverrides={manufacturingCostingOverrides}
                    />
                  ) : (
                    <BomZeroPricePrintDocument
                      bom={bom}
                      departmentBreakdown={zeroPriceDepartmentBreakdown}
                      mainCategoryTitle={productMainCategory?.title || null}
                      costingMethod={costingMethod}
                      totalItemCount={zeroPriceItemCount}
                    />
                  )}
                </PrintDocument>

                <div className="flex flex-col gap-8">
                  {departmentBreakdown.map((group) => (
                    <div key={group.departmentId} className="flex flex-col gap-3">
                      <div className="flex items-end justify-between gap-2 px-0.5">
                        <h5 className="text-sm font-semibold text-gray-800">{group.title}</h5>
                        {canUpdateBom && group.departmentId !== UNCATEGORIZED_ID && (
                          <Link
                            href={getLocalizedHref(`/products/${code}/boms/${dimensionId}/edit/${group.departmentId}`)}
                            className="text-xs text-gray-500 hover:underline"
                          >
                            {translate("Edit Department BOM", "تعديل قائمة مواد القسم")}
                          </Link>
                        )}
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <Table className="w-full table-fixed text-nowrap" highlightOnHover verticalSpacing="xs">
                          <Table.Thead className="bg-gray-50">
                            <Table.Tr className="h-10">
                              <Table.Th w="12%" className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                {translate("Material Code", "كود")}
                              </Table.Th>
                              <Table.Th w="26%" className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                {translate("Material Name", "الصنف")}
                              </Table.Th>
                              <Table.Th w="8%" className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                {translate("Unit", "الوحدة")}
                              </Table.Th>
                              <Table.Th w="9%" className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                {translate("Quantity", "الكمية")}
                              </Table.Th>
                              <Table.Th w="12%" className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                {translate("Unit Price (EGP)", "سعر الوحدة (ج.م)")}
                              </Table.Th>
                              <Table.Th w="13%" className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                {translate("Total (EGP)", "الإجمالي (ج.م)")}
                              </Table.Th>
                              <Table.Th w="15%" className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                {translate("Notes", "الملاحظات")}
                              </Table.Th>
                              <Table.Th w="5%" />
                            </Table.Tr>
                          </Table.Thead>
                          <Table.Tbody>
                            {group.items.map((item) => {
                              const effectiveMethod = getRowCostingMethod(item.id, costingMethod, itemCostingOverrides);
                              const bomMethodUnitCost = getMaterialCostPrice(item.material, costingMethod);
                              const lineCost = getFlattenedRowLineCost(item, effectiveMethod);
                              const enteredUnit = item.unitOfMeasurementSelected ?? item.material.unitOfMeasurement;
                              const zeroValueClass = "text-ochre-600";
                              const canPickAlternative = bomMethodUnitCost === 0 || item.id in itemCostingOverrides;

                              return (
                                <UnitToggle
                                  key={`${item.id}:${enteredUnit}`}
                                  baseUnit={item.material.unitOfMeasurement}
                                  unitConversions={item.material.unitConversions}
                                  defaultUnit={enteredUnit}
                                >
                                  {({ unit, factor, toggleButton }) => (
                                    <Table.Tr className="text-gray-600">
                                      <Table.Td>
                                        <div className="flex items-center gap-1.5">
                                          <ProtectedLink
                                            permission={PERMISSIONS.READ_MATERIALS}
                                            href={`/warehouse/materials/${item.material.code}`}
                                            className="font-mono text-xs text-gray-500 hover:underline"
                                          >
                                            {item.material.code}
                                          </ProtectedLink>
                                          <CopyButton text={item.material.code} />
                                        </div>
                                      </Table.Td>
                                      <Table.Td>
                                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                          <ProtectedLink
                                            permission={PERMISSIONS.READ_MATERIALS}
                                            href={`/warehouse/materials/${item.material.code}`}
                                            className="truncate font-medium text-gray-800 hover:underline"
                                          >
                                            {item.material.title}
                                          </ProtectedLink>
                                          {item.sourceBomItem?.mmSourcingType &&
                                            isPurchasedMmSourcing(item.sourceBomItem.mmSourcingType) && (
                                              <Tooltip
                                                withArrow
                                                multiline
                                                maw={280}
                                                label={translate(
                                                  "Raw material costs for this item are not included in this BOM; only this material’s price is counted, like any other material.",
                                                  "لا تُحتسب تكاليف المواد الأولية لهذا الصنف في هذه القائمة؛ يُحتسب سعر هذه المادة فقط كأي مادة أخرى.",
                                                )}
                                              >
                                                <Badge
                                                  size="xs"
                                                  variant="light"
                                                  color="gray"
                                                  radius="sm"
                                                  className="shrink-0 cursor-help"
                                                >
                                                  {translate("Purchased Manufactured Material", "مادة مصنّعة مشتراة")}
                                                </Badge>
                                              </Tooltip>
                                            )}
                                          {item.sourceBomItem?.noLongerUsed && <NoLongerUsedBadge />}
                                        </div>
                                      </Table.Td>
                                      <Table.Td>
                                        <div className="flex items-center gap-1">
                                          {getMaterialUnitLabel(unit, locale)}
                                          {toggleButton}
                                        </div>
                                      </Table.Td>
                                      <Table.Td
                                        className={`font-medium ${
                                          quantityMode === "legacy" && item.legacyQuantity === null
                                            ? "text-gray-400"
                                            : item.quantityRequired === 0
                                              ? zeroValueClass
                                              : "text-gray-800"
                                        }`}
                                      >
                                        {quantityMode === "legacy" && item.legacyQuantity === null
                                          ? "-"
                                          : formatEnteredQuantityForDisplay(
                                              item.quantityRequired,
                                              enteredUnit,
                                              unit,
                                              item.material,
                                            )}
                                      </Table.Td>
                                      <Table.Td>
                                        <BomItemUnitPrice
                                          material={item.material}
                                          bomCostingMethod={costingMethod}
                                          effectiveMethod={effectiveMethod}
                                          displayFactor={factor}
                                          canPickAlternative={canPickAlternative}
                                          onSelectMethod={(method) => handleItemCostingMethodChange(item.id, method)}
                                        />
                                      </Table.Td>
                                      <Table.Td
                                        className={`font-medium ${lineCost === 0 ? zeroValueClass : "text-gray-800"}`}
                                      >
                                        {formatMoney(lineCost)}
                                      </Table.Td>
                                      <Table.Td className="text-gray-500">
                                        <div className="flex flex-col gap-0.5 overflow-hidden">
                                          {item.notes ? <span className="truncate">{item.notes}</span> : null}
                                          {item.parentManufacturedMaterialTitle && (
                                            <span className="truncate text-xs text-gray-400">
                                              {translate("Required for", "مطلوب لـ")}:{" "}
                                              <span className="font-medium text-gray-800">
                                                {item.parentManufacturedMaterialTitle}
                                              </span>
                                            </span>
                                          )}
                                          {!item.notes && !item.parentManufacturedMaterialTitle ? "-" : null}
                                        </div>
                                      </Table.Td>
                                      <Table.Td>
                                        {!item.parentManufacturedMaterialTitle && item.sourceBomItem && (
                                          <PermissionGuard permission={PERMISSIONS.UPDATE_PRODUCT_BOM}>
                                            <Menu position="bottom-end" withinPortal>
                                              <Menu.Target>
                                                <ActionIcon
                                                  variant="subtle"
                                                  color="gray"
                                                  size="sm"
                                                  radius="md"
                                                  aria-label={translate("Item actions", "إجراءات البند")}
                                                >
                                                  <EllipsisVertical size={14} />
                                                </ActionIcon>
                                              </Menu.Target>
                                              <Menu.Dropdown>
                                                <Menu.Item
                                                  leftSection={<Pencil size={14} />}
                                                  onClick={() => handleOpenUpdateModal(item.sourceBomItem!)}
                                                >
                                                  {translate("Edit", "تعديل")}
                                                </Menu.Item>
                                                <Menu.Item
                                                  leftSection={<Trash2 size={14} />}
                                                  color="clay"
                                                  onClick={() => {
                                                    deleteMutation.reset();
                                                    setItemToDelete(item.sourceBomItem);
                                                  }}
                                                >
                                                  {translate("Delete", "حذف")}
                                                </Menu.Item>
                                              </Menu.Dropdown>
                                            </Menu>
                                          </PermissionGuard>
                                        )}
                                      </Table.Td>
                                    </Table.Tr>
                                  )}
                                </UnitToggle>
                              );
                            })}
                          </Table.Tbody>
                          <Table.Tfoot className="bg-gray-50">
                            <Table.Tr className="h-10 border-t border-b-0! border-gray-200 font-medium text-gray-800">
                              <Table.Td>{translate("Total", "الإجمالي")}</Table.Td>
                              <Table.Td colSpan={4} className="text-gray-500">
                                {group.itemCount} {translate("Items", "بند")}
                              </Table.Td>
                              <Table.Td className={group.totalCost === 0 ? "text-ochre-600" : undefined}>
                                {formatMoney(group.totalCost)}
                              </Table.Td>
                              <Table.Td
                                className="text-gray-500"
                                title={translate("Share Percentage", "النسبة المئوية للإجمالي")}
                              >
                                {group.sharePercent.toFixed(1)}%
                              </Table.Td>
                              <Table.Td />
                            </Table.Tr>
                          </Table.Tfoot>
                        </Table>
                      </div>
                    </div>
                  ))}
                </div>

                {manufacturingRows.length > 0 && (
                  <>
                    <Divider variant="dashed" />

                    <ManufacturingCostsSection
                      rows={manufacturingRows}
                      totalManufacturingCost={totals.totalManufacturingCost}
                      manufacturingCostingOverrides={manufacturingCostingOverrides}
                      onSelectManufacturingCostMethod={handleManufacturingCostingMethodChange}
                      onEditItem={handleOpenUpdateModal}
                      onDeleteItem={(item) => {
                        deleteMutation.reset();
                        setItemToDelete(item);
                      }}
                    />
                  </>
                )}

                <Divider variant="dashed" />

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                  <CalculationCard
                    label={translate("Total Material Cost", "إجمالي تكلفة المواد")}
                    value={formatMoney(totals.totalMaterialCost, currency)}
                    hint={translate(
                      `Sum of quantity × ${getCostingMethodLabel(costingMethod, "en")} for all material rows`,
                      `مجموع الكمية × ${getCostingMethodLabel(costingMethod, "ar")} لكل صفوف المواد`,
                    )}
                    icon={<Wallet size={18} />}
                  />
                  <CalculationCard
                    label={translate("Total Manufacturing Cost", "إجمالي تكلفة التصنيع")}
                    value={formatMoney(totals.totalManufacturingCost, currency)}
                    hint={translate(
                      "Sum of quantity × last outsourcing manufacturing cost for externally manufactured materials, or the market manufacturing cost when that last cost is missing",
                      "مجموع الكمية × آخر تكلفة تصنيع للمواد المصنعة خارجيًا، أو تكلفة التصنيع السوقية عند غياب آخر تكلفة",
                    )}
                    icon={<Wallet size={18} />}
                  />
                  <CalculationCard
                    label={translate("Grand Total Cost", "إجمالي التكلفة الكلية")}
                    value={formatMoney(totals.grandTotalCost, currency)}
                    hint={translate(
                      "Total material cost + total outsourcing cost",
                      "إجمالي تكلفة المواد + إجمالي تكلفة التصنيع الخارجي",
                    )}
                    icon={<Wallet size={18} />}
                  />
                  {canReadPricingFactor && totals.estimatedUnitPrice != null && (
                    <CalculationCard
                      label={translate("Estimated Product Price", "السعر التقديري للمنتج")}
                      value={formatMoney(totals.estimatedUnitPrice, currency)}
                      hint={translate(
                        "Material cost + manufacturing cost, then multiplied by pricing factor",
                        "تكلفة المواد + تكلفة التصنيع ثم تضرب في معامل التسعير",
                      )}
                      icon={<Calculator size={18} />}
                    />
                  )}
                </div>

                <Divider variant="dashed" />

                <BomItemModal
                  opened={modalOpened}
                  close={closeModal}
                  dimensionId={dimensionId}
                  itemToUpdate={itemToUpdate}
                  setItemToUpdate={setItemToUpdate}
                  existingItems={bomItems}
                  bomStatus={bom.bomStatus}
                />

                <Modal
                  opened={departmentPrintOpened}
                  onClose={handleCloseDepartmentPrint}
                  title={translate("Print Department BOM", "طباعة قائمة مواد قسم")}
                >
                  <div className="flex flex-col gap-4">
                    <p className="text-sm text-gray-600">
                      {translate(
                        "Print the BOM lines for one production department. Prices and costs can be included or omitted.",
                        "اطبع بنود قائمة المواد لقسم إنتاج واحد. يمكن تضمين الأسعار والتكاليف أو إخفاؤها.",
                      )}
                    </p>

                    <DataSelect
                      label={translate("Production Department", "قسم الانتاج")}
                      placeholder={translate("Select a production department...", "اختر قسم إنتاج...")}
                      value={departmentPrintDepartmentId}
                      setValue={setDepartmentPrintDepartmentId}
                      data={departmentPrintOptions}
                      searchable
                      nothingFoundMessage={translate("No departments found", "لا توجد أقسام")}
                    />

                    <Checkbox
                      checked={departmentPrintIncludePrices}
                      onChange={(event) => setDepartmentPrintIncludePrices(event.currentTarget.checked)}
                      label={translate("Include prices and costs", "تضمين الأسعار والتكاليف")}
                      radius="md"
                    />

                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="default" radius="md" onClick={handleCloseDepartmentPrint}>
                        {translate("Cancel", "إلغاء")}
                      </Button>
                      <Button
                        color="haze"
                        radius="md"
                        disabled={!departmentPrintDepartmentId}
                        onClick={handleConfirmDepartmentPrint}
                      >
                        {translate("Print", "طباعة")}
                      </Button>
                    </div>
                  </div>
                </Modal>

                <Modal
                  opened={quantityModeOpened}
                  onClose={closeQuantityModeModal}
                  title={translate("Quantity Display Mode", "وضع عرض الكمية")}
                  size="lg"
                >
                  <div className="flex flex-col gap-4">
                    <p className="text-sm text-gray-600">
                      {translate(
                        "Choose which quantity value to use across the BOM view and printed documents.",
                        "اختر قيمة الكمية المستخدمة في عرض قائمة المواد والمستندات المطبوعة.",
                      )}
                    </p>

                    <Radio.Group
                      value={quantityMode}
                      onChange={(value) => {
                        setQuantityMode(value as QuantityDisplayMode);
                        resetZeroPriceAlert();
                      }}
                    >
                      <div className="flex flex-col gap-3">
                        <Radio
                          value="required"
                          label={translate("Required Quantity (Standard)", "الكمية المطلوبة (الافتراضية)")}
                          description={translate(
                            "Display standard required quantities. Items with no required quantity are hidden.",
                            "عرض الكميات المطلوبة الافتراضية. يتم إخفاء البنود التي بدون كمية مطلوبة.",
                          )}
                        />
                        <Radio
                          value="legacy"
                          label={translate("Legacy Quantity", "الكمية القديمة")}
                          description={translate(
                            "Display legacy quantities for comparison. Printable documents will also use legacy quantities.",
                            "عرض الكميات القديمة للمقارنة. ستعتمد المستندات المطبوعة أيضاً على الكمية القديمة.",
                          )}
                        />
                      </div>
                    </Radio.Group>

                    <div className="flex justify-end pt-2">
                      <Button color="teal" radius="md" onClick={closeQuantityModeModal}>
                        {translate("Done", "تم")}
                      </Button>
                    </div>
                  </div>
                </Modal>

                <BulkZeroCostingModal
                  opened={bulkZeroCostingOpened}
                  onClose={closeBulkZeroCosting}
                  items={zeroEffectivePriceItems}
                  bomCostingMethod={costingMethod}
                  onApply={handleBulkZeroCostingApply}
                />

                <BulkZeroManufacturingCostModal
                  opened={bulkZeroManufacturingCostOpened}
                  onClose={closeBulkZeroManufacturingCost}
                  items={zeroEffectiveManufacturingCostItems}
                  onApply={handleBulkZeroManufacturingCostApply}
                />

                <DeleteModal
                  opened={!!itemToDelete}
                  onClose={() => {
                    setItemToDelete(null);
                    deleteMutation.reset();
                  }}
                  title={translate("Delete BOM item?", "حذف بند قائمة المواد؟")}
                  subTitle={
                    itemToDelete
                      ? translate(
                          `You're about to delete "${itemToDelete.material.title}" from this BOM.`,
                          `أنت على وشك حذف "${itemToDelete.material.title}" من قائمة المواد.`,
                        )
                      : ""
                  }
                  warning={
                    bom.bomStatus === PRODUCT_BOM_STATUSES.READY
                      ? `${translate("This action cannot be undone.", "هذا الإجراء لا يمكن التراجع عنه.")} ${getReadyBomDemotionWarning(translate)}`
                      : translate("This action cannot be undone.", "هذا الإجراء لا يمكن التراجع عنه.")
                  }
                  action={() => {
                    if (itemToDelete) deleteMutation.mutate(itemToDelete.id);
                  }}
                  loading={deleteMutation.isPending}
                  error={deleteError}
                />

                <DeleteModal
                  opened={deleteAllOpened}
                  onClose={handleCloseDeleteAll}
                  title={translate("Delete all BOM items?", "حذف جميع بنود قائمة المواد؟")}
                  subTitle={translate(
                    `You're about to permanently delete the entire BOM for this dimension (${bomItems.length} items across all production departments).`,
                    `أنت على وشك حذف قائمة المواد بالكامل لهذا المقاس بشكل دائم (${bomItems.length} بند عبر جميع أقسام الانتاج).`,
                  )}
                  warning={
                    bom.bomStatus === PRODUCT_BOM_STATUSES.READY
                      ? `${translate(
                          "This removes every BOM row for this dimension and cannot be undone.",
                          "سيؤدي هذا إلى إزالة كل صفوف قائمة المواد لهذا المقاس ولا يمكن التراجع عنه.",
                        )} ${getReadyBomDemotionWarning(translate)}`
                      : translate(
                          "This removes every BOM row for this dimension and cannot be undone.",
                          "سيؤدي هذا إلى إزالة كل صفوف قائمة المواد لهذا المقاس ولا يمكن التراجع عنه.",
                        )
                  }
                  action={() => {
                    if (canConfirmDeleteAll) deleteAllMutation.mutate();
                  }}
                  loading={deleteAllMutation.isPending}
                  error={deleteAllError}
                  disabled={!canConfirmDeleteAll}
                >
                  <TextInput
                    label={translate(
                      `Type ${DELETE_ALL_CONFIRM_PHRASE} to confirm`,
                      `اكتب ${DELETE_ALL_CONFIRM_PHRASE} للتأكيد`,
                    )}
                    placeholder={DELETE_ALL_CONFIRM_PHRASE}
                    value={deleteAllConfirmText}
                    onChange={(event) => setDeleteAllConfirmText(event.currentTarget.value)}
                    radius="md"
                    autoComplete="off"
                    data-autofocus
                  />
                </DeleteModal>
              </section>
            )}
          </>
        )
      )}
    </LayoutBox>
  );
}

function CalculationCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex h-10 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">{icon}</div>
      <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">{label}</p>
      <p className="text-xl font-semibold text-gray-900">{value}</p>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

function NoLongerUsedBadge() {
  const { translate } = useI18n();

  return (
    <Tooltip
      withArrow
      multiline
      maw={280}
      label={translate(
        "This line is kept only for comparison with the legacy quantity. The current required quantity is 0.",
        "هذا البند محفوظ للمقارنة مع الكمية القديمة فقط. الكمية المطلوبة الحالية هي 0.",
      )}
    >
      <Badge size="xs" variant="light" color="ochre" radius="sm" className="shrink-0 cursor-help">
        {translate("No longer used", "لم يعد مستخدماً")}
      </Badge>
    </Tooltip>
  );
}

function ManufacturingCostsSection({
  rows,
  totalManufacturingCost,
  manufacturingCostingOverrides,
  onSelectManufacturingCostMethod,
  onEditItem,
  onDeleteItem,
}: {
  rows: ManufacturingCostRow[];
  totalManufacturingCost: number;
  manufacturingCostingOverrides: Record<string, ManufacturingCostingMethod>;
  onSelectManufacturingCostMethod: (rowId: string, method: ManufacturingCostingMethod) => void;
  onEditItem: (item: BomItemWithMaterial) => void;
  onDeleteItem: (item: BomItemWithMaterial) => void;
}) {
  const { locale, translate, translation } = useI18n();

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-start gap-2.5">
        <div className="bg-ochre-50 text-ochre-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
          <Factory size={16} />
        </div>
        <div className="flex flex-col gap-1">
          <h4 className="text-lg font-semibold text-gray-900">{translate("Manufactured Materials", "المواد المصنعة")}</h4>

          <p className="text-xs text-gray-500">
            {translate(
              "Materials manufactured from other raw materials, either in-house or by an external manufacturer",
              "المواد التي يتم تصنيعها من مواد أولية أخرى، سواء داخل الشركة أو لدى مُصنّع خارجي",
            )}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <Table className="text-nowrap" highlightOnHover verticalSpacing="xs">
          <Table.Thead className="bg-gray-50">
            <Table.Tr className="h-10">
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Material Code", "كود المادة")}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Manufactured Material", "المادة المصنعة")}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Manufacturing Source", "مصدر التصنيع")}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Production Department", "قسم الانتاج")}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Quantity", "الكمية")}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate(
                  `Unit Manufacturing Cost (${translation.currency})`,
                  `تكلفة التصنيع للوحدة (${translation.currency})`,
                )}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate(
                  `Total Manufacturing Cost (${translation.currency})`,
                  `إجمالي تكلفة التصنيع (${translation.currency})`,
                )}
              </Table.Th>
              <Table.Th className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                {translate("Notes", "الملاحظات")}
              </Table.Th>
              <Table.Th w={0} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => {
              const effectiveMethod = getRowManufacturingCostingMethod(row.id, manufacturingCostingOverrides);
              const lineCost = getManufacturingRowCost(row, effectiveMethod);
              const canPickAlternative =
                row.isExternallyManufactured &&
                ((row.lastOutsourcingCost ?? 0) === 0 || row.id in manufacturingCostingOverrides);

              return (
                <Table.Tr key={row.id} className="text-gray-600">
                  <Table.Td>
                    <div className="flex items-center gap-1.5">
                      <ProtectedLink
                        permission={PERMISSIONS.READ_MATERIALS}
                        href={`/warehouse/materials/${row.materialCode}`}
                        className="font-mono text-xs text-gray-500 hover:underline"
                      >
                        {row.materialCode}
                      </ProtectedLink>
                      <CopyButton text={row.materialCode} />
                    </div>
                  </Table.Td>
                  <Table.Td>
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <ProtectedLink
                        permission={PERMISSIONS.READ_MATERIALS}
                        href={`/warehouse/materials/${row.materialCode}`}
                        className="font-medium text-gray-800 hover:underline"
                      >
                        {row.materialTitle}
                      </ProtectedLink>
                      {row.sourceBomItem.noLongerUsed && <NoLongerUsedBadge />}
                    </div>
                  </Table.Td>
                  <Table.Td>
                    {row.sourceBomItem.mmSourcingType ? (
                      <Badge size="xs" variant="light" color="gray" radius="sm">
                        {getMmSourcingTypeLabel(row.sourceBomItem.mmSourcingType, locale)}
                      </Badge>
                    ) : (
                      "-"
                    )}
                  </Table.Td>
                  <Table.Td>
                    <span className="text-sm text-gray-600">
                      {row.productionSubDepartment
                        ? getProductionSubDepartmentLabel(row.productionSubDepartment, locale)
                        : "-"}
                    </span>
                  </Table.Td>
                  <Table.Td
                    className={`font-medium ${
                      row.sourceBomItem.noLongerUsed && row.quantityRequired === 0 ? "text-ochre-600" : "text-gray-800"
                    }`}
                  >
                    {formatQuantity(row.quantityRequired)}
                  </Table.Td>
                  <Table.Td>
                    {row.isExternallyManufactured ? (
                      <ManufacturingUnitCost
                        row={row}
                        effectiveMethod={effectiveMethod}
                        canPickAlternative={canPickAlternative}
                        onSelectMethod={(method) => onSelectManufacturingCostMethod(row.id, method)}
                      />
                    ) : (
                      "-"
                    )}
                  </Table.Td>
                  <Table.Td
                    className={`font-medium ${
                      row.isExternallyManufactured ? (lineCost === 0 ? "text-ochre-600" : "text-gray-800") : "text-gray-800"
                    }`}
                  >
                    {row.isExternallyManufactured ? formatMoney(lineCost) : "-"}
                  </Table.Td>
                  <Table.Td className="text-gray-500">
                    {row.notes ? <span className="truncate">{row.notes}</span> : "-"}
                  </Table.Td>
                  <Table.Td>
                    <PermissionGuard permission={PERMISSIONS.UPDATE_PRODUCT_BOM}>
                      <Menu position="bottom-end" withinPortal>
                        <Menu.Target>
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="sm"
                            radius="md"
                            aria-label={translate("Item actions", "إجراءات البند")}
                          >
                            <EllipsisVertical size={14} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item leftSection={<Pencil size={14} />} onClick={() => onEditItem(row.sourceBomItem)}>
                            {translate("Edit", "تعديل")}
                          </Menu.Item>
                          <Menu.Item
                            leftSection={<Trash2 size={14} />}
                            color="clay"
                            onClick={() => onDeleteItem(row.sourceBomItem)}
                          >
                            {translate("Delete", "حذف")}
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </PermissionGuard>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
          <Table.Tfoot className="bg-gray-50">
            <Table.Tr className="h-10 border-t border-b-0! border-gray-200 font-medium text-gray-800">
              <Table.Td>{translate("Total", "الإجمالي")}</Table.Td>
              <Table.Td colSpan={5} className="text-gray-500">
                {rows.length} {translate("Items", "بند")}
              </Table.Td>
              <Table.Td className={totalManufacturingCost === 0 ? "text-ochre-600" : undefined}>
                {formatMoney(totalManufacturingCost)}
              </Table.Td>
              <Table.Td />
              <Table.Td />
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      </div>
    </section>
  );
}
