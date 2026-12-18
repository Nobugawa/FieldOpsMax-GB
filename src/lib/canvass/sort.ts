export type AlphaOrder = "az" | "za";

export function compareNames(a: string, b: string, order: AlphaOrder = "az"): number {
  const result = a.localeCompare(b, "en", { sensitivity: "base" });
  return order === "za" ? -result : result;
}

export function sortByName<T>(rows: readonly T[], order: AlphaOrder, nameOf: (row: T) => string): T[] {
  return [...rows].sort((a, b) => compareNames(nameOf(a), nameOf(b), order));
}
