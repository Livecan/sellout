import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Price } from "@/components/currency/price";
import { ItemPhoto } from "@/components/item/item-photo";
import { AvailabilityText, BookingRequiredBadge, PrivateBadge, StatusBadge } from "@/components/item/item-badges";
import type { ExchangeRates } from "@/lib/currency";
import type { Item } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ItemCard({ item, rates, isFirstRow }: { item: Item; rates: ExchangeRates; isFirstRow?: boolean }) {
  const isSold = item.status === "sold";
  return (
    <Link href={`/items/${item.id}`} className="group block focus-visible:outline-none">
      <Card
        className={cn(
          "gap-0 overflow-hidden py-0 transition-shadow group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring",
          isSold && "opacity-60",
        )}
      >
        <div className="relative">
          <ItemPhoto
            image={item.images[0]}
            alt={item.title}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            preload={isFirstRow}
          />
          <div className="absolute top-2 left-2 flex gap-1">
            {item.isPrivate && <PrivateBadge />}
            <StatusBadge status={item.status} />
          </div>
        </div>
        <div className="space-y-1 p-4">
          <h2 className="line-clamp-2 font-medium leading-snug">{item.title}</h2>
          <Price amountEur={item.price} rates={rates} className="text-lg font-semibold" />
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {item.bookingRequired && !isSold && <BookingRequiredBadge />}
          </div>
          <AvailabilityText item={item} className="text-xs text-muted-foreground" />
        </div>
      </Card>
    </Link>
  );
}
