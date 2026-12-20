import type { SalesContractReceptionColumn, SalesContractReceptionRow, SalesContractReceptions } from "@/types/reports";

export type MatrixColumn =
  | { kind: "identity"; key: "reviewNumber" | "customerName" | "workOrderNumber" | "startedAt" | "deliveryTime" }
  | { kind: "category"; group: "products" | "suppliedProducts" | "materials"; column: SalesContractReceptionColumn }
  | {
      kind: "total";
      key:
        | "productsTotal"
        | "productsReceived"
        | "suppliedTotal"
        | "suppliedReceived"
        | "materialsTotal"
        | "materialsReceived"
        | "grandTotal"
        | "grandReceived";
    };

export function buildMatrixColumns(data: SalesContractReceptions): MatrixColumn[] {
  return [
    { kind: "identity", key: "reviewNumber" },
    { kind: "identity", key: "customerName" },
    { kind: "identity", key: "workOrderNumber" },
    { kind: "identity", key: "startedAt" },
    { kind: "identity", key: "deliveryTime" },
    ...data.columns.products.map((column) => ({ kind: "category" as const, group: "products" as const, column })),
    { kind: "total", key: "productsTotal" },
    { kind: "total", key: "productsReceived" },
    ...data.columns.suppliedProducts.map((column) => ({
      kind: "category" as const,
      group: "suppliedProducts" as const,
      column,
    })),
    { kind: "total", key: "suppliedTotal" },
    { kind: "total", key: "suppliedReceived" },
    ...data.columns.materials.map((column) => ({ kind: "category" as const, group: "materials" as const, column })),
    { kind: "total", key: "materialsTotal" },
    { kind: "total", key: "materialsReceived" },
    { kind: "total", key: "grandTotal" },
    { kind: "total", key: "grandReceived" },
  ];
}

export function reportIdentityCounts(rows: SalesContractReceptionRow[]) {
  return {
    contracts: rows.length,
    customers: new Set(rows.map((row) => row.customerId)).size,
  };
}

export function matrixGroupSpans(data: SalesContractReceptions) {
  return {
    identity: 5,
    products: data.columns.products.length + 2,
    suppliedProducts: data.columns.suppliedProducts.length + 2,
    materials: data.columns.materials.length + 2,
    grand: 2,
  };
}
