import { Suspense } from "react";
import Link from "next/link";
import { LockOpen } from "lucide-react";
import { ItemBrowser } from "@/components/item/item-browser";
import { LocalTime } from "@/components/local-time";
import { getAllItems } from "@/lib/items";
import { getCategories } from "@/lib/categories";
import { getExchangeRates } from "@/lib/exchange-rates";
import { getPrivateItemsAccess } from "@/lib/auth";
import { siteConfig } from "@/lib/site-config";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Things for sale</h1>
        <p className="text-muted-foreground">{siteConfig.tagline} Prices are in EUR; other currencies are approximate.</p>
      </section>
      {/* Which items are listed depends on the visitor's access cookie, so this part renders per request. */}
      <Suspense fallback={<p className="py-16 text-center text-muted-foreground">Loading items…</p>}>
        <VisibleItems />
      </Suspense>
    </div>
  );
}

async function VisibleItems() {
  const [allItems, categories, rates, access] = await Promise.all([
    getAllItems(),
    getCategories(),
    getExchangeRates(),
    getPrivateItemsAccess(),
  ]);
  // Filter here on the server: private items must never be sent to a visitor without access.
  const items = access.canSeePrivateItems ? allItems : allItems.filter((item) => !item.isPrivate);
  const privateCount = allItems.filter((item) => item.isPrivate).length;

  return (
    <div className="space-y-6">
      {access.accessExpiresAt && privateCount > 0 && (
        <p className="flex items-center gap-2 rounded-lg border bg-background px-4 py-3 text-sm">
          <LockOpen className="size-4 shrink-0" />
          <span>
            You can see {privateCount} private {privateCount === 1 ? "item" : "items"} until{" "}
            <LocalTime isoTimestamp={access.accessExpiresAt.toISOString()} />.
          </span>
        </p>
      )}
      <ItemBrowser items={items} categories={categories} rates={rates} />
      {!access.canSeePrivateItems && privateCount > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          Got an access code from me?{" "}
          <Link href="/access" className="underline">
            Enter it here
          </Link>
          .
        </p>
      )}
    </div>
  );
}
