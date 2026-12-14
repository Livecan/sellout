import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { LockOpen } from "lucide-react";
import { AccessCodeForm } from "@/components/access-code-form";
import { LocalTime } from "@/components/local-time";
import { getPrivateItemsAccess } from "@/lib/auth";

export const metadata: Metadata = { title: "Access code", robots: { index: false } };

export default function AccessPage({ searchParams }: PageProps<"/access">) {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Private items</h1>
        <p className="text-muted-foreground">
          Some items are only shown to people I know. If I sent you a code, enter it here to see them for the
          next two hours.
        </p>
      </div>
      <Suspense>
        <AccessStatus searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AccessStatus({ searchParams }: Pick<PageProps<"/access">, "searchParams">) {
  const [{ code }, access] = await Promise.all([searchParams, getPrivateItemsAccess()]);
  const sharedCode = typeof code === "string" ? code : undefined;

  if (access.canSeePrivateItems && !sharedCode) {
    return (
      <div className="flex items-start gap-3 rounded-lg border bg-background p-4 text-sm">
        <LockOpen className="mt-0.5 size-4 shrink-0" />
        <p>
          Private items are unlocked
          {access.accessExpiresAt && (
            <>
              {" "}until <LocalTime isoTimestamp={access.accessExpiresAt.toISOString()} />
            </>
          )}
          .{" "}
          <Link href="/" className="underline">
            See all items
          </Link>
        </p>
      </div>
    );
  }
  return <AccessCodeForm defaultCode={sharedCode} />;
}
