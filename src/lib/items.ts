import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ObjectId, type WithId, type Document } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { isItemStatus, type Item, type ItemImage } from "@/lib/types";

export const ITEMS_COLLECTION = "items";
export const ITEMS_CACHE_TAG = "items";

/** Full ISO timestamp from a Date or date-like string (hand-edited documents may hold either), or null. */
function toIsoTimestamp(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Returns "YYYY-MM-DD" for a Date or date-like string, or null when empty/invalid. */
function toIsoDate(value: unknown): string | null {
  return toIsoTimestamp(value)?.slice(0, 10) ?? null;
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toItemImages(value: unknown): ItemImage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((image) => image && typeof image.url === "string")
    .map((image) => ({
      url: image.url,
      publicId: typeof image.publicId === "string" ? image.publicId : "",
      width: typeof image.width === "number" ? image.width : undefined,
      height: typeof image.height === "number" ? image.height : undefined,
    }));
}

/**
 * Converts a raw MongoDB document into an Item. Tolerant of missing or oddly typed
 * fields, because documents may also be edited by hand in Atlas/Compass.
 */
function toItem(doc: WithId<Document>): Item {
  const createdAt = toIsoTimestamp(doc.createdAt) ?? doc._id.getTimestamp().toISOString();
  return {
    id: doc._id.toString(),
    title: String(doc.title ?? "Untitled"),
    description: String(doc.description ?? ""),
    price: toNumberOrNull(doc.price) ?? 0,
    bookingRequired: Boolean(doc.bookingRequired),
    bookingFee: toNumberOrNull(doc.bookingFee),
    categories: Array.isArray(doc.categories)
      ? doc.categories.map((category: unknown) => String(category).trim()).filter(Boolean)
      : [],
    images: toItemImages(doc.images),
    availableFrom: toIsoDate(doc.availableFrom),
    availableNote: String(doc.availableNote ?? ""),
    status: isItemStatus(doc.status) ? doc.status : "available",
    isPrivate: doc.isPrivate === true,
    createdAt,
    updatedAt: toIsoTimestamp(doc.updatedAt) ?? createdAt,
  };
}

/** All items, newest first, including sold and private ones (callers filter private items). Cached; refreshed on admin edits and every few minutes. */
export async function getAllItems(): Promise<Item[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(ITEMS_CACHE_TAG);

  const db = await getDb();
  const docs = await db.collection(ITEMS_COLLECTION).find().sort({ createdAt: -1, _id: -1 }).toArray();
  return docs.map(toItem);
}

/** One item by its id, or null when the id is invalid or not found. */
export async function getItemById(itemId: string): Promise<Item | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(ITEMS_CACHE_TAG);

  if (!ObjectId.isValid(itemId)) return null;
  const db = await getDb();
  const doc = await db.collection(ITEMS_COLLECTION).findOne({ _id: new ObjectId(itemId) });
  return doc ? toItem(doc) : null;
}
