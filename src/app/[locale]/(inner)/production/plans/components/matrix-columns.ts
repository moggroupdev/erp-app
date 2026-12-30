import type { ProductionPlanBoard, ProductionPlanCategoryColumn } from "@/types/production-plan";

export type PlanMatrixColumn =
  | { kind: "identity"; key: "reviewNumber" | "customerName" | "currentAction" }
  | { kind: "category"; group: "products" | "materials"; column: ProductionPlanCategoryColumn }
  | { kind: "total"; key: "grandTotal" }
  | { kind: "meta"; key: "status" | "plannedDeliveryDate" | "weekNumber" | "completedPercent" | "notes" };

export type PlanCellTarget = {
  batchId: string;
  group: "products" | "materials" | "all";
  categoryId?: string;
  categoryTitle?: string;
};

export function buildPlanMatrixColumns(
  data: ProductionPlanBoard,
  { showStatus }: { showStatus: boolean },
): PlanMatrixColumn[] {
  return [
    { kind: "identity", key: "reviewNumber" },
    { kind: "identity", key: "customerName" },
    ...(showStatus ? [{ kind: "meta" as const, key: "status" as const }] : []),
    { kind: "identity", key: "currentAction" },
    ...data.columns.products.map((column) => ({ kind: "category" as const, group: "products" as const, column })),
    ...data.columns.materials.map((column) => ({ kind: "category" as const, group: "materials" as const, column })),
    { kind: "total", key: "grandTotal" },
    { kind: "meta", key: "plannedDeliveryDate" },
    { kind: "meta", key: "weekNumber" },
    { kind: "meta", key: "completedPercent" },
    { kind: "meta", key: "notes" },
  ];
}
