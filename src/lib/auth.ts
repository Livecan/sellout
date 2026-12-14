import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, isValidSessionToken } from "@/lib/session";
import { ACCESS_COOKIE_NAME, getAccessTokenExpiry } from "@/lib/access-code";

export async function isAdminLoggedIn(): Promise<boolean> {
  const cookieStore = await cookies();
  // The expiry check reads the current time, which must happen per request, never at prerender.
  await io();
  return isValidSessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

/**
 * Call at the top of every admin page and server action. proxy.ts already guards
 * /admin, but server actions can be called directly, so each one checks again.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdminLoggedIn())) redirect("/admin/login");
}

export interface PrivateItemsAccess {
  canSeePrivateItems: boolean;
  /** Set when access comes from an access code (not for the logged-in admin). */
  accessExpiresAt: Date | null;
}

/** Whether this request may see private items: the admin always can, visitors after entering a code. */
export async function getPrivateItemsAccess(): Promise<PrivateItemsAccess> {
  if (await isAdminLoggedIn()) return { canSeePrivateItems: true, accessExpiresAt: null };
  const cookieStore = await cookies();
  const expiresAt = await getAccessTokenExpiry(cookieStore.get(ACCESS_COOKIE_NAME)?.value);
  return expiresAt === null
    ? { canSeePrivateItems: false, accessExpiresAt: null }
    : { canSeePrivateItems: true, accessExpiresAt: new Date(expiresAt) };
}
