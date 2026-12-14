"use client";

import { CURRENCIES } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { setSelectedCurrency, useSelectedCurrency } from "./use-selected-currency";

export function CurrencySwitcher() {
  const selected = useSelectedCurrency();
  return (
    <div role="radiogroup" aria-label="Display currency" className="inline-flex rounded-lg border bg-background p-0.5">
      {CURRENCIES.map((currency) => (
        <button
          key={currency}
          type="button"
          role="radio"
          aria-checked={selected === currency}
          onClick={() => setSelectedCurrency(currency)}
          className={cn(
            "cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
            selected === currency
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {currency}
        </button>
      ))}
    </div>
  );
}
