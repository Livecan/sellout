import type { Item } from "@/lib/types";

/** The distinct category names used by these items, alphabetical. Names differing only in case count once. */
export function collectCategoryNames(items: Item[]): string[] {
  const byLowercase = new Map<string, string>();
  for (const item of items) {
    for (const name of item.categories) {
      if (!byLowercase.has(name.toLowerCase())) byLowercase.set(name.toLowerCase(), name);
    }
  }
  return [...byLowercase.values()].sort((a, b) => a.localeCompare(b));
}

export function hasCategory(item: Item, name: string): boolean {
  return item.categories.some((category) => category.toLowerCase() === name.toLowerCase());
}
