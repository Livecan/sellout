import Link from "next/link";
import { ExternalLink, Lock, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ItemPhoto } from "@/components/item/item-photo";
import { DeleteItemButton, ItemStatusSelect } from "@/components/admin/item-row-controls";
import { requireAdmin } from "@/lib/auth";
import { getAllItems } from "@/lib/items";
import { formatMoney } from "@/lib/currency";
import type { Item } from "@/lib/types";

const TIMESTAMP_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Bratislava",
});

function sumPrices(items: Item[]): string {
  return formatMoney(items.reduce((total, item) => total + item.price, 0), "EUR");
}

export default async function AdminItemsPage() {
  await requireAdmin();
  const items = await getAllItems();

  const soldItems = items.filter((item) => item.status === "sold");
  const bookedItems = items.filter((item) => item.status === "booked");
  const availableItems = items.filter((item) => item.status === "available");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Items</h1>
          <p className="text-sm text-muted-foreground">
            {availableItems.length} available ({sumPrices(availableItems)}) · {bookedItems.length} booked (
            {sumPrices(bookedItems)}) · {soldItems.length} sold ({sumPrices(soldItems)})
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/items/new">
            <Plus /> Add item
          </Link>
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border bg-background p-8 text-center text-muted-foreground">
          No items yet. Start with “Add item”.
        </p>
      ) : (
        <div className="rounded-lg border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Photo</TableHead>
                <TableHead>Title</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Categories</TableHead>
                <TableHead className="w-28 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="size-12 overflow-hidden rounded-md">
                      <ItemPhoto image={item.images[0]} alt="" sizes="48px" />
                    </div>
                  </TableCell>
                  {/* The table keeps cells on one line by default; let long titles wrap (at most two lines). */}
                  <TableCell className="w-full min-w-48 whitespace-normal">
                    <Link
                      href={`/admin/items/${item.id}/edit`}
                      title={item.title}
                      className="line-clamp-2 font-medium break-words hover:underline"
                    >
                      {item.isPrivate && <Lock className="mr-1 inline size-3.5 align-[-2px]" aria-label="Private" />}
                      {item.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Added {TIMESTAMP_FORMAT.format(new Date(item.createdAt))}
                      {item.updatedAt !== item.createdAt && ` · updated ${TIMESTAMP_FORMAT.format(new Date(item.updatedAt))}`}
                      {item.bookingRequired &&
                        ` · Booking fee ${item.bookingFee !== null ? formatMoney(item.bookingFee, "EUR") : "—"}`}
                    </p>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(item.price, "EUR")}</TableCell>
                  <TableCell>
                    <ItemStatusSelect itemId={item.id} status={item.status} />
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {item.categories.map((name) => (
                        <Badge key={name} variant="outline">
                          {name}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <Hint label="Open on the site (new tab)">
                        <Button asChild variant="ghost" size="icon-sm" aria-label={`View ${item.title}`}>
                          <Link href={`/items/${item.id}`} target="_blank">
                            <ExternalLink />
                          </Link>
                        </Button>
                      </Hint>
                      <Hint label="Edit">
                        <Button asChild variant="ghost" size="icon-sm" aria-label={`Edit ${item.title}`}>
                          <Link href={`/admin/items/${item.id}/edit`}>
                            <Pencil />
                          </Link>
                        </Button>
                      </Hint>
                      <DeleteItemButton itemId={item.id} title={item.title} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
