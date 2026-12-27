import type { ProductionPlanBoard, ProductionPlanCategoryColumn } from "@/types/production-plan";

export type PlanMatrixColumn =
  | { kind: "identity"; key: "reviewNumber" | "customerName" }
  | { kind: "category"; group: "products" | "materials"; column: ProductionPlanCategoryColumn }
  | { kind: "total"; key: "productsTotal" | "materialsTotal" | "grandTotal" }
  | { kind: "meta"; key: "plannedDeliveryDate" | "weekNumber" | "deliveredPercent" | "notes" };

export type PlanCellTarget = {
  batchId: string;
  group: "products" | "materials" | "all";
  categoryId?: string;
};

export function buildPlanMatrixColumns(data: ProductionPlanBoard): PlanMatrixColumn[] {
  return [
    { kind: "identity", key: "reviewNumber" },
    { kind: "identity", key: "customerName" },
    ...data.columns.products.map((column) => ({ kind: "category" as const, group: "products" as const, column })),
    { kind: "total", key: "productsTotal" },
    ...data.columns.materials.map((column) => ({ kind: "category" as const, group: "materials" as const, column })),
    { kind: "total", key: "materialsTotal" },
    { kind: "total", key: "grandTotal" },
    { kind: "meta", key: "plannedDeliveryDate" },
    { kind: "meta", key: "weekNumber" },
    { kind: "meta", key: "deliveredPercent" },
    { kind: "meta", key: "notes" },
  ];
}
