// Authenticator-style access codes for private items.
//
// A new 6-digit code starts every hour. Each code can be entered for two hours: the hour it
// was issued and the following one, so a code sent at 13:58 still works at 14:05.
// Entering a code unlocks private items in that browser for ACCESS_DURATION_SECONDS.
// Codes are computed from SESSION_SECRET and the hour number, so nothing is stored.

import { computeSignature, createSignedToken, getSignedTokenExpiry, isEqualConstantTime } from "@/lib/session";

export const ACCESS_COOKIE_NAME = "sellout_access";
export const ACCESS_DURATION_SECONDS = 2 * 60 * 60;
const ACCESS_TOKEN_PURPOSE = "private-items";

const CODE_PERIOD_MS = 60 * 60 * 1000;
/** The current period plus this many earlier ones are accepted. */
const ACCEPTED_EARLIER_PERIODS = 1;
const CODE_DIGITS = 6;

export interface AccessCode {
  code: string;
  /** When this code became the current one. */
  issuedAt: Date;
  /** When the next code takes over (this one keeps working until `expiresAt`). */
  replacedAt: Date;
  /** After this moment the code is rejected. */
  expiresAt: Date;
}

async function computeCodeForPeriod(periodNumber: number): Promise<string> {
  const signature = await computeSignature(`access-code.${periodNumber}`);
  const number = new DataView(signature).getUint32(0) % 10 ** CODE_DIGITS;
  return number.toString().padStart(CODE_DIGITS, "0");
}

/** The code that is current at the given moment (ms since epoch). */
export async function getAccessCodeAt(timestamp: number): Promise<AccessCode> {
  const periodNumber = Math.floor(timestamp / CODE_PERIOD_MS);
  const issuedAt = periodNumber * CODE_PERIOD_MS;
  return {
    code: await computeCodeForPeriod(periodNumber),
    issuedAt: new Date(issuedAt),
    replacedAt: new Date(issuedAt + CODE_PERIOD_MS),
    expiresAt: new Date(issuedAt + (ACCEPTED_EARLIER_PERIODS + 1) * CODE_PERIOD_MS),
  };
}

/**
 * The code in use right now and the one that follows it.
 * Reads the clock, so call it only while rendering a request (never at build time).
 */
export async function getCurrentAndNextAccessCodes(): Promise<{ current: AccessCode; next: AccessCode }> {
  const current = await getAccessCodeAt(Date.now());
  return { current, next: await getAccessCodeAt(current.replacedAt.getTime()) };
}

/** Removes spaces and dashes people may type, e.g. "123 456". */
export function normalizeAccessCode(input: string): string {
  return input.replace(/[\s-]/g, "");
}

export async function isValidAccessCode(input: string, now: number): Promise<boolean> {
  const code = normalizeAccessCode(input);
  if (!new RegExp(`^\\d{${CODE_DIGITS}}$`).test(code)) return false;
  const currentPeriod = Math.floor(now / CODE_PERIOD_MS);
  let isMatch = false;
  // Check every accepted period (no early exit) so timing doesn't reveal which one matched.
  for (let offset = 0; offset <= ACCEPTED_EARLIER_PERIODS; offset++) {
    if (isEqualConstantTime(code, await computeCodeForPeriod(currentPeriod - offset))) isMatch = true;
  }
  return isMatch;
}

export async function createAccessToken(): Promise<string> {
  return createSignedToken(ACCESS_TOKEN_PURPOSE, ACCESS_DURATION_SECONDS);
}

/** When the visitor's private-items access ends (ms since epoch), or null if they have none. */
export async function getAccessTokenExpiry(token: string | undefined): Promise<number | null> {
  return getSignedTokenExpiry(ACCESS_TOKEN_PURPOSE, token);
}
