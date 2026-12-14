import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/mongodb";
import { CURRENCIES, isCurrencyCode, type ExchangeRates } from "@/lib/currency";

/** Free, key-less API. Rates are per 1 EUR and update daily. */
const RATES_API_URL = "https://open.er-api.com/v6/latest/EUR";

/** Used only if the API is down. Approximate rates from December 2026. */
const FALLBACK_RATES: ExchangeRates = { EUR: 1, GBP: 0.83, USD: 1.08, RWF: 1600 };

export const SETTINGS_COLLECTION = "settings";
/** `settings` document that can pin a rate by hand, e.g. { _id: "exchangeRates", overrides: { RWF: 1550 } }. */
const RATE_OVERRIDES_DOCUMENT_ID = "exchangeRates";

async function fetchLiveRates(): Promise<Partial<ExchangeRates>> {
  try {
    const response = await fetch(RATES_API_URL);
    if (!response.ok) return {};
    const body = (await response.json()) as { result?: string; rates?: Record<string, number> };
    if (body.result !== "success" || !body.rates) return {};
    return Object.fromEntries(
      CURRENCIES.filter((code) => typeof body.rates?.[code] === "number").map((code) => [code, body.rates![code]]),
    );
  } catch {
    return {};
  }
}

async function getRateOverrides(): Promise<Partial<ExchangeRates>> {
  const db = await getDb();
  const doc = await db
    .collection<{ _id: string; overrides?: Record<string, unknown> }>(SETTINGS_COLLECTION)
    .findOne({ _id: RATE_OVERRIDES_DOCUMENT_ID });
  const overrides = doc?.overrides ?? {};
  return Object.fromEntries(
    Object.entries(overrides).filter(
      ([code, rate]) => isCurrencyCode(code) && typeof rate === "number" && rate > 0,
    ),
  );
}

/** EUR → other currency rates: manual overrides win, then live rates, then built-in fallbacks. */
export async function getExchangeRates(): Promise<ExchangeRates> {
  "use cache";
  cacheLife("hours");
  cacheTag("exchange-rates");

  const [liveRates, overrides] = await Promise.all([fetchLiveRates(), getRateOverrides()]);
  return { ...FALLBACK_RATES, ...liveRates, ...overrides, EUR: 1 };
}
