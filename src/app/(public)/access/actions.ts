"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE_NAME, ACCESS_DURATION_SECONDS, createAccessToken, isValidAccessCode } from "@/lib/access-code";

export interface UnlockFormState {
  error?: string;
}

/** Only same-site paths like "/items/abc", so the form can't be used to redirect elsewhere. */
function getSafeReturnPath(value: FormDataEntryValue | null): string {
  const path = String(value ?? "");
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/";
}

export async function unlockPrivateItems(_previous: UnlockFormState, formData: FormData): Promise<UnlockFormState> {
  const code = String(formData.get("code") ?? "");
  if (!(await isValidAccessCode(code, Date.now()))) {
    // Slow down guessing a little.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "That code is wrong or has expired. Ask me for the current one." };
  }
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_COOKIE_NAME, await createAccessToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_DURATION_SECONDS,
  });
  redirect(getSafeReturnPath(formData.get("returnTo")));
}
