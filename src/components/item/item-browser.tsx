"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ItemCard } from "@/components/item/item-card";
import type { ExchangeRates } from "@/lib/currency";
import type { Category, Item, ItemStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_SORT_ORDER: Record<ItemStatus, number> = { available: 0, booked: 1, sold: 2 };

/** Available first, then booked, then sold; within each group the most recently changed first. */
function compareForHomePage(a: Item, b: Item): number {
  const byStatus = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
  if (byStatus !== 0) return byStatus;
  return b.updatedAt.localeCompare(a.updatedAt); // ISO timestamps sort correctly as strings
}

interface ItemBrowserProps {
  items: Item[];
  categories: Category[];
  rates: ExchangeRates;
}

/** Home page grid with category filter chips and a "show sold" toggle. Filtering happens in the browser. */
export function ItemBrowser({ items, categories, rates }: ItemBrowserProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isShowingSold, setIsShowingSold] = useState(false);

  const soldCount = items.filter((item) => item.status === "sold").length;
  const itemsForSale = isShowingSold ? items : items.filter((item) => item.status !== "sold");

  // Only offer categories that currently contain something.
  const visibleCategories = categories.filter((category) =>
    itemsForSale.some((item) => item.categories.includes(category.slug)),
  );
  const activeCategory = visibleCategories.some((category) => category.slug === selectedCategory)
    ? selectedCategory
    : null;

  const shownItems = itemsForSale
    .filter((item) => !activeCategory || item.categories.includes(activeCategory))
    .toSorted(compareForHomePage);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <CategoryChip label="All" isActive={!activeCategory} onClick={() => setSelectedCategory(null)} />
          {visibleCategories.map((category) => (
            <CategoryChip
              key={category.id}
              label={category.name}
              isActive={activeCategory === category.slug}
              onClick={() => setSelectedCategory(category.slug)}
            />
          ))}
        </div>
        {soldCount > 0 && (
          <div className="flex items-center gap-2">
            <Switch id="show-sold" checked={isShowingSold} onCheckedChange={setIsShowingSold} />
            <Label htmlFor="show-sold" className="text-sm text-muted-foreground">
              Show sold items ({soldCount})
            </Label>
          </div>
        )}
      </div>

      {shownItems.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">Nothing here at the moment.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shownItems.map((item, index) => (
            <ItemCard key={item.id} item={item} rates={rates} isFirstRow={index < 4} />
          ))}
        </div>
      )}
    </div>
  );
}

function CategoryChip({ label, isActive, onClick }: { label: string; isActive: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors",
        isActive ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent",
      )}
    >
      {label}
    </button>
  );
}
