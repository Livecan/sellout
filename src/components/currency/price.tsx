"use client";

import { BASE_CURRENCY, formatMoney, formatPriceInCurrency, type ExchangeRates } from "@/lib/currency";
import { useSelectedCurrency } from "./use-selected-currency";

interface PriceProps {
  amountEur: number;
  rates: ExchangeRates;
  /** Also show the original EUR price underneath when another currency is selected. */
  showOriginal?: boolean;
  className?: string;
}

export function Price({ amountEur, rates, showOriginal = false, className }: PriceProps) {
  const currency = useSelectedCurrency();
  if (amountEur === 0) return <span className={className}>Free</span>;

  return (
    <span className={className}>
      {formatPriceInCurrency(amountEur, currency, rates)}
      {showOriginal && currency !== BASE_CURRENCY && (
        <span className="block text-sm font-normal text-muted-foreground">
          {formatMoney(amountEur, BASE_CURRENCY)}
        </span>
      )}
    </span>
  );
}
