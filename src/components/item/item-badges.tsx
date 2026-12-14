import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Item } from "@/lib/types";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatAvailableFromDate(isoDate: string): string {
  return DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}

// A fixed time zone gives the same text on the server and in the browser.
const ADDED_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Bratislava",
});

/** "12 Dec 2026" for an ISO timestamp such as an item's createdAt. */
export function formatAddedDate(isoTimestamp: string): string {
  return ADDED_DATE_FORMAT.format(new Date(isoTimestamp));
}

export function StatusBadge({ status }: { status: Item["status"] }) {
  if (status === "sold") return <Badge variant="secondary">Sold</Badge>;
  if (status === "booked") return <Badge className="bg-amber-500 text-white hover:bg-amber-500">Booked</Badge>;
  return null;
}

/** Marks items that only access-code holders (and the admin) can see. */
export function PrivateBadge() {
  return (
    <Badge className="bg-slate-900 text-white hover:bg-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-100">
      <Lock /> Private
    </Badge>
  );
}

export function BookingRequiredBadge() {
  return <Badge variant="outline">Booking required</Badge>;
}

/** "Available from 15 Jan 2027 · after we move out", or the note alone, or nothing. */
export function AvailabilityText({ item, className }: { item: Item; className?: string }) {
  const parts = [
    item.availableFrom ? `Available from ${formatAvailableFromDate(item.availableFrom)}` : null,
    item.availableNote || null,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return <p className={className}>{parts.join(" · ")}</p>;
}
