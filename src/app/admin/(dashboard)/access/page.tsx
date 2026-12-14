import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AccessCodeShare } from "@/components/admin/access-code-share";
import { requireAdmin } from "@/lib/auth";
import { getAllItems } from "@/lib/items";
import { getCurrentAndNextAccessCodes } from "@/lib/access-code";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = { title: "Access code" };

const TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Bratislava",
});

/** "123456" → "123 456", easier to read out or type. */
function formatCodeForReading(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

export default async function AdminAccessCodePage() {
  await requireAdmin(); // also marks the page as per-request, so reading the clock below is allowed
  const [{ current, next }, items] = await Promise.all([getCurrentAndNextAccessCodes(), getAllItems()]);
  const privateCount = items.filter((item) => item.isPrivate).length;
  const shareUrl = `${siteConfig.url}/access?code=${current.code}`;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Access code</h1>
        <p className="text-sm text-muted-foreground">
          Send this code to people you trust. With it they can see the {privateCount} private{" "}
          {privateCount === 1 ? "item" : "items"} for 2 hours. A new code starts every hour, and each code can be
          entered for 2 hours. Times are Slovak time.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current code</CardTitle>
          <CardDescription>
            Since {TIME_FORMAT.format(current.issuedAt)} · can be entered until {TIME_FORMAT.format(current.expiresAt)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="font-mono text-5xl font-semibold tracking-widest tabular-nums">
            {formatCodeForReading(current.code)}
          </p>
          <AccessCodeShare code={current.code} shareUrl={shareUrl} replacedAt={current.replacedAt.toISOString()} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Next code</CardTitle>
          <CardDescription>
            From {TIME_FORMAT.format(next.issuedAt)} until {TIME_FORMAT.format(next.expiresAt)}, useful for sending
            ahead of time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-2xl tracking-widest text-muted-foreground tabular-nums">
            {formatCodeForReading(next.code)}
          </p>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        To make an item private, tick “Private” when editing it. Codes can&apos;t be revoked one by one; changing
        SESSION_SECRET invalidates every code and access at once (and logs you out).
      </p>
    </div>
  );
}
