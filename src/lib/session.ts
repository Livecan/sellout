// Minimal signed tokens, all derived from SESSION_SECRET: the admin session cookie,
// the visitor's private-items cookie and the hourly access codes.
// Uses Web Crypto so it works both in proxy.ts and in server actions.

export const SESSION_COOKIE_NAME = "sellout_admin";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters.");
  }
  return secret;
}

/** Raw HMAC-SHA256 of `value` keyed with SESSION_SECRET. */
export async function computeSignature(value: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
}

async function signValue(value: string): Promise<string> {
  return Buffer.from(await computeSignature(value)).toString("base64url");
}

/** Constant-time string comparison, so signatures can't be guessed byte by byte. */
export function isEqualConstantTime(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index++) {
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return difference === 0;
}

/**
 * Creates a token "<expiresAtMs>.<signature>" for one purpose (e.g. "admin").
 * A token signed for one purpose is never accepted for another.
 */
export async function createSignedToken(purpose: string, durationSeconds: number): Promise<string> {
  const expiresAt = Date.now() + durationSeconds * 1000;
  return `${expiresAt}.${await signValue(`${purpose}.${expiresAt}`)}`;
}

/** Returns when the token expires (ms since epoch), or null if it is missing, forged or expired. */
export async function getSignedTokenExpiry(purpose: string, token: string | undefined): Promise<number | null> {
  if (!token) return null;
  const [expiresAtText, signature] = token.split(".");
  const expiresAt = Number(expiresAtText);
  if (!signature || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;
  return isEqualConstantTime(signature, await signValue(`${purpose}.${expiresAt}`)) ? expiresAt : null;
}

export async function createSessionToken(): Promise<string> {
  return createSignedToken("admin", SESSION_DURATION_SECONDS);
}

export async function isValidSessionToken(token: string | undefined): Promise<boolean> {
  return (await getSignedTokenExpiry("admin", token)) !== null;
}

/** Compares a submitted password with ADMIN_PASSWORD without leaking timing information. */
export async function isCorrectAdminPassword(password: string): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("ADMIN_PASSWORD is not set.");
  // Compare signatures of both values so the comparison length doesn't depend on the input.
  return isEqualConstantTime(await signValue(`pw.${password}`), await signValue(`pw.${expected}`));
}
