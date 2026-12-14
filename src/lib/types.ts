export const ITEM_STATUSES = ["available", "booked", "sold"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export function isItemStatus(value: unknown): value is ItemStatus {
  return typeof value === "string" && (ITEM_STATUSES as readonly string[]).includes(value);
}

export interface ItemImage {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
}

/** An item as used by the UI. All prices are in EUR. Dates are ISO "YYYY-MM-DD" strings. */
export interface Item {
  id: string;
  title: string;
  description: string;
  price: number;
  bookingRequired: boolean;
  bookingFee: number | null;
  /** Free-text category names, e.g. ["Furniture", "Kids"]. The home page filters on these. */
  categories: string[];
  images: ItemImage[];
  availableFrom: string | null;
  availableNote: string;
  status: ItemStatus;
  /** Only shown to the admin and to visitors who entered an access code. */
  isPrivate: boolean;
  /** ISO timestamps. updatedAt changes on every save or status change; it equals createdAt until then. */
  createdAt: string;
  updatedAt: string;
}
