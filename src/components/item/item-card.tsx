"use client";

import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { ExternalLink, Images } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Price } from "@/components/currency/price";
import { ItemPhoto } from "@/components/item/item-photo";
import { PhotoLightbox } from "@/components/item/photo-lightbox";
import {
  AvailabilityText,
  BookingRequiredBadge,
  PrivateBadge,
  StatusBadge,
  formatAddedDate,
} from "@/components/item/item-badges";
import type { ExchangeRates } from "@/lib/currency";
import type { Item } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Markdown → plain text for the short preview (the clamp only works reliably on plain text). */
function toPlainText(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // [text](url) → text
    .replace(/^\s{0,3}(#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?)/gm, "") // headings, list markers, quotes
    .replace(/(\*\*|__|\*|_|`|~~)/g, "")
    .replace(/\s*\n\s*/g, " ")
    .trim();
}

export function ItemCard({ item, rates, isFirstRow }: { item: Item; rates: ExchangeRates; isFirstRow?: boolean }) {
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const isSold = item.status === "sold";
  const detailsUrl = `/items/${item.id}`;
  const hasPhotos = item.images.length > 0;

  return (
    <Card className={cn("gap-0 overflow-hidden py-0", isSold && "opacity-60")}>
      <div className="relative">
        {hasPhotos ? (
          <button
            type="button"
            onClick={() => setPhotoIndex(0)}
            aria-label={`Show photos of ${item.title}`}
            className="block w-full cursor-zoom-in focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            <ItemPhoto
              image={item.images[0]}
              alt={item.title}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              preload={isFirstRow}
            />
          </button>
        ) : (
          <ItemPhoto image={undefined} alt={item.title} sizes="100vw" />
        )}
        <div className="pointer-events-none absolute top-2 left-2 flex gap-1">
          {item.isPrivate && <PrivateBadge />}
          <StatusBadge status={item.status} />
        </div>
        {item.images.length > 1 && (
          <span className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-xs text-white">
            <Images className="size-3.5" aria-hidden /> {item.images.length}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <h2 className="font-medium leading-snug">
          {/* Opens in a new tab, so visitors keep their place in the list. */}
          <a href={detailsUrl} target="_blank" rel="noopener" className="hover:underline">
            {item.title}
          </a>
        </h2>
        <Price amountEur={item.price} rates={rates} className="text-lg font-semibold" />
        {item.description && <ExpandableDescription markdown={item.description} />}
        {item.bookingRequired && !isSold && (
          <div className="pt-1">
            <BookingRequiredBadge />
          </div>
        )}
        <AvailabilityText item={item} className="text-xs text-muted-foreground" />
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-muted-foreground">
          <span>Added {formatAddedDate(item.createdAt)}</span>
          <a href={detailsUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1 hover:text-foreground">
            Details <ExternalLink className="size-3" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>

      <PhotoLightbox images={item.images} title={item.title} index={photoIndex} onIndexChange={setPhotoIndex} />
    </Card>
  );
}

/** Three lines of the description; "See more" shows the full, formatted text in place. */
function ExpandableDescription({ markdown }: { markdown: string }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);
  const previewRef = useRef<HTMLParagraphElement>(null);
  const plainText = toPlainText(markdown);
  const hasFormatting = plainText !== markdown.trim();

  // "See more" only appears when the text is actually cut off (or has formatting the preview drops).
  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const measure = () => setIsClamped(preview.scrollHeight > preview.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(preview);
    return () => observer.disconnect();
  }, [isExpanded]);

  const canExpand = isClamped || hasFormatting;

  return (
    <div className="text-sm text-muted-foreground">
      {isExpanded ? (
        <div className="space-y-2 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-5">
          <Markdown>{markdown}</Markdown>
        </div>
      ) : (
        <p ref={previewRef} className="line-clamp-3">
          {plainText}
        </p>
      )}
      {(canExpand || isExpanded) && (
        <button
          type="button"
          onClick={() => setIsExpanded((expanded) => !expanded)}
          aria-expanded={isExpanded}
          className="mt-1 cursor-pointer font-medium text-foreground hover:underline"
        >
          {isExpanded ? "See less" : "See more"}
        </button>
      )}
    </div>
  );
}
