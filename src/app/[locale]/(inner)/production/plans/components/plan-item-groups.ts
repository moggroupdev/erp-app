import { normalizeSearchText } from "@/lib/helpers/normalize-search-text";
import type { ProductDimension } from "@/types/product";

type GroupableCategory = {
  categoryId: string;
  categoryTitle: string;
  categoryLegacyCode: string;
};

type GroupableUnit = GroupableCategory & {
  serialNumber: string;
  contractItemId: string;
  contractItemTitle: string | null;
  productDimension: Pick<ProductDimension, "length" | "depth" | "diameter" | "height"> | null;
  productCode: string;
  productTitle: string;
};

type GroupableMaterial = GroupableCategory & {
  contractItemTitle: string | null;
  materialCode: string;
  materialTitle: string;
};

export type ProductGroup<T extends GroupableUnit> = Pick<
  GroupableUnit,
  "contractItemId" | "contractItemTitle" | "productDimension" | "productCode" | "productTitle"
> & {
  /** Units matching the current search. */
  units: T[];
  allUnits: T[];
  unitsFiltered: boolean;
};

export type ProductCategoryGroup<T extends GroupableUnit> = GroupableCategory & { products: ProductGroup<T>[] };

export type MaterialCategoryGroup<T extends GroupableMaterial> = GroupableCategory & { lines: T[] };

export function sortByLegacyCode<T extends { categoryLegacyCode: string; categoryTitle: string }>(groups: T[]) {
  return groups.sort(
    (a, b) => a.categoryLegacyCode.localeCompare(b.categoryLegacyCode) || a.categoryTitle.localeCompare(b.categoryTitle),
  );
}

/** Groups units by main category, then by contract item (one product line of the contract). */
export function groupUnits<T extends GroupableUnit>(units: T[]): ProductCategoryGroup<T>[] {
  const categories = new Map<string, ProductCategoryGroup<T>>();
  for (const unit of units) {
    let category = categories.get(unit.categoryId);
    if (!category) {
      category = {
        categoryId: unit.categoryId,
        categoryTitle: unit.categoryTitle,
        categoryLegacyCode: unit.categoryLegacyCode,
        products: [],
      };
      categories.set(unit.categoryId, category);
    }
    let product = category.products.find((line) => line.contractItemId === unit.contractItemId);
    if (!product) {
      product = {
        contractItemId: unit.contractItemId,
        contractItemTitle: unit.contractItemTitle,
        productDimension: unit.productDimension,
        productCode: unit.productCode,
        productTitle: unit.productTitle,
        units: [],
        allUnits: [],
        unitsFiltered: false,
      };
      category.products.push(product);
    }
    product.units.push(unit);
  }

  return sortByLegacyCode([...categories.values()]).map((category) => ({
    ...category,
    products: category.products
      .sort((a, b) => a.productTitle.localeCompare(b.productTitle) || a.productCode.localeCompare(b.productCode))
      .map((product) => {
        const sortedUnits = [...product.units].sort((a, b) => a.serialNumber.localeCompare(b.serialNumber));
        return { ...product, units: sortedUnits, allUnits: sortedUnits };
      }),
  }));
}

export function groupMaterials<T extends GroupableMaterial>(lines: T[]): MaterialCategoryGroup<T>[] {
  const categories = new Map<string, MaterialCategoryGroup<T>>();
  for (const line of lines) {
    let category = categories.get(line.categoryId);
    if (!category) {
      category = {
        categoryId: line.categoryId,
        categoryTitle: line.categoryTitle,
        categoryLegacyCode: line.categoryLegacyCode,
        lines: [],
      };
      categories.set(line.categoryId, category);
    }
    category.lines.push(line);
  }

  return sortByLegacyCode([...categories.values()]).map((category) => ({
    ...category,
    lines: [...category.lines].sort(
      (a, b) => a.materialTitle.localeCompare(b.materialTitle) || a.materialCode.localeCompare(b.materialCode),
    ),
  }));
}

function haystackIncludes(query: string, values: Array<string | null | undefined>) {
  return values.map(normalizeSearchText).join(" ").includes(query);
}

/** `query` must already be normalized with `normalizeSearchText`. */
export function filterProductGroups<T extends GroupableUnit>(
  groups: ProductCategoryGroup<T>[],
  query: string,
): ProductCategoryGroup<T>[] {
  if (!query) return groups;
  return groups
    .map((category) => ({
      ...category,
      products: category.products.flatMap((product) => {
        const lineMatches = haystackIncludes(query, [
          product.contractItemTitle,
          product.productTitle,
          product.productCode,
          category.categoryTitle,
        ]);
        if (lineMatches) return [{ ...product, units: product.allUnits, unitsFiltered: false }];
        const matchedUnits = product.allUnits.filter((unit) => normalizeSearchText(unit.serialNumber).includes(query));
        if (matchedUnits.length === 0) return [];
        return [{ ...product, units: matchedUnits, unitsFiltered: matchedUnits.length !== product.allUnits.length }];
      }),
    }))
    .filter((category) => category.products.length > 0);
}

/** `query` must already be normalized with `normalizeSearchText`. */
export function filterMaterialGroups<T extends GroupableMaterial>(
  groups: MaterialCategoryGroup<T>[],
  query: string,
): MaterialCategoryGroup<T>[] {
  if (!query) return groups;
  return groups
    .map((category) => ({
      ...category,
      lines: category.lines.filter((line) =>
        haystackIncludes(query, [line.contractItemTitle, line.materialTitle, line.materialCode, category.categoryTitle]),
      ),
    }))
    .filter((category) => category.lines.length > 0);
}

export function countGroupResults(productGroups: { products: unknown[] }[], materialGroups: { lines: unknown[] }[]): number {
  return (
    productGroups.reduce((sum, category) => sum + category.products.length, 0) +
    materialGroups.reduce((sum, category) => sum + category.lines.length, 0)
  );
}
