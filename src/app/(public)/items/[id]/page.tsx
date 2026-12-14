import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import { ArrowLeft, CalendarClock, CalendarPlus, Lock, Tag } from "lucide-react";
import { AccessCodeForm } from "@/components/access-code-form";
import { Price } from "@/components/currency/price";
import { PhotoGallery } from "@/components/item/photo-gallery";
import { AvailabilityText, PrivateBadge, StatusBadge, formatAddedDate } from "@/components/item/item-badges";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getItemById } from "@/lib/items";
import { getExchangeRates } from "@/lib/exchange-rates";
import { getPrivateItemsAccess } from "@/lib/auth";
import { buildItemUrl } from "@/lib/site-config";
import type { ExchangeRates } from "@/lib/currency";
import type { Item } from "@/lib/types";

/** Cloudinary URL cropped to the 1200×630 size link previews (WhatsApp, Facebook…) expect. */
function buildPreviewImageUrl(imageUrl: string): string {
  return imageUrl.replace("/upload/", "/upload/c_fill,w_1200,h_630,g_auto,f_jpg,q_auto/");
}

export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = await getItemById(id);
  if (!item) return { title: "Item not found" };
  // Link previews (WhatsApp, Facebook…) never carry the access cookie, so private items stay anonymous.
  if (item.isPrivate) return { title: "Private item", robots: { index: false } };
  const description = item.description.slice(0, 160);
  const image = item.images[0];
  return {
    title: item.title,
    description,
    openGraph: {
      title: item.title,
      description,
      images: image ? [{ url: buildPreviewImageUrl(image.url), width: 1200, height: 630 }] : [],
    },
  };
}

export default function ItemPage({ params }: PageProps<"/items/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All items
      </Link>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <ItemDetails params={params} />
      </Suspense>
    </div>
  );
}

async function ItemDetails({ params }: Pick<PageProps<"/items/[id]">, "params">) {
  const { id } = await params;
  const [item, rates, access] = await Promise.all([
    getItemById(id),
    getExchangeRates(),
    getPrivateItemsAccess(),
  ]);
  if (!item) notFound();
  if (item.isPrivate && !access.canSeePrivateItems) return <LockedItem returnTo={`/items/${item.id}`} />;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <PhotoGallery images={item.images} title={item.title} />

      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{item.title}</h1>
            <div className="flex shrink-0 gap-1">
              {item.isPrivate && <PrivateBadge />}
              <StatusBadge status={item.status} />
            </div>
          </div>
          <Price amountEur={item.price} rates={rates} showOriginal className="text-2xl font-semibold" />
        </div>

        <ul className="space-y-2 text-sm text-muted-foreground">
          {(item.availableFrom || item.availableNote) && (
            <li className="flex items-center gap-2">
              <CalendarClock className="size-4 shrink-0" />
              <AvailabilityText item={item} />
            </li>
          )}
          {item.categories.length > 0 && (
            <li className="flex items-center gap-2">
              <Tag className="size-4 shrink-0" />
              {item.categories.join(", ")}
            </li>
          )}
          <li className="flex items-center gap-2">
            <CalendarPlus className="size-4 shrink-0" />
            Added <time dateTime={item.createdAt}>{formatAddedDate(item.createdAt)}</time>
          </li>
        </ul>

        <ContactSection item={item} rates={rates} />

        {item.description && (
          <div className="prose-sm max-w-none space-y-3 border-t pt-6 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
            <Markdown>{item.description}</Markdown>
          </div>
        )}
      </div>
    </div>
  );
}

function LockedItem({ returnTo }: { returnTo: string }) {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-lg border bg-background p-6">
      <div className="flex items-center gap-2">
        <Lock className="size-5" />
        <h1 className="text-xl font-semibold">This item is private</h1>
      </div>
      <p className="text-sm text-muted-foreground">
        It&apos;s only shown to people I know. Enter the access code I sent you to see it.
      </p>
      <AccessCodeForm returnTo={returnTo} />
    </div>
  );
}

function ContactSection({ item, rates }: { item: Item; rates: ExchangeRates }) {
  const itemReference = `"${item.title}" (${buildItemUrl(item.id)})`;

  if (item.status === "sold") {
    return <p className="rounded-lg border bg-muted p-4 text-sm">This item has been sold.</p>;
  }

  if (item.status === "booked") {
    return (
      <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 p-4 text-sm">
        <p>This item is booked by someone else. Message me if you’d like to be next in line.</p>
        <WhatsAppButton message={`Hi, if ${itemReference} becomes available again, I'm interested.`} label="Ask to be next in line" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {item.bookingRequired && item.bookingFee !== null && (
        <div className="rounded-lg border bg-background p-4 text-sm">
          <p className="font-medium">Booking required</p>
          <p className="text-muted-foreground">
            Pay a booking fee of <Price amountEur={item.bookingFee} rates={rates} className="font-medium text-foreground" /> and
            I’ll keep the item for you. Message me to arrange it.
          </p>
        </div>
      )}
      <WhatsAppButton
        size="lg"
        message={
          item.bookingRequired
            ? `Hi, I'd like to book ${itemReference}.`
            : `Hi, I'm interested in ${itemReference}.`
        }
        label={item.bookingRequired ? "Book via WhatsApp" : "Message me on WhatsApp"}
      />
    </div>
  );
}
