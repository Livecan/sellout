export const BASE_CURRENCY = "EUR";
export const CURRENCIES = ["EUR", "GBP", "USD", "RWF"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

/** How many units of each currency one EUR buys. */
export type ExchangeRates = Record<CurrencyCode, number>;

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}

/** Converted prices are rounded so they look like real prices, not exchange-rate noise. */
const ROUNDING_STEP: Record<CurrencyCode, number> = {
  EUR: 0, // EUR is the entered price: shown exactly as typed
  GBP: 1,
  USD: 1,
  RWF: 100,
};

export function convertFromEur(amountEur: number, currency: CurrencyCode, rates: ExchangeRates): number {
  if (currency === BASE_CURRENCY || amountEur === 0) return amountEur;
  const converted = amountEur * rates[currency];
  const step = ROUNDING_STEP[currency];
  return Math.max(step, Math.round(converted / step) * step);
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const hasCents = !Number.isInteger(amount);
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    // "$271" rather than "US$271"; RWF keeps its code because its symbol ("RF") is not widely recognised.
    currencyDisplay: currency === "RWF" ? "code" : "narrowSymbol",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(amount);
}

/** Formats a EUR amount in the chosen currency, prefixed with "≈" when it is a conversion. */
export function formatPriceInCurrency(amountEur: number, currency: CurrencyCode, rates: ExchangeRates): string {
  const formatted = formatMoney(convertFromEur(amountEur, currency, rates), currency);
  return currency === BASE_CURRENCY || amountEur === 0 ? formatted : `≈ ${formatted}`;
}
