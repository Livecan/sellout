import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/mongodb";
import type { Category } from "@/lib/types";

export const CATEGORIES_COLLECTION = "categories";
export const CATEGORIES_CACHE_TAG = "categories";

/** All categories sorted by their `order` field, then by name. */
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATEGORIES_CACHE_TAG);

  const db = await getDb();
  const docs = await db.collection(CATEGORIES_COLLECTION).find().sort({ order: 1, name: 1 }).toArray();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    slug: String(doc.slug ?? ""),
    name: String(doc.name ?? doc.slug ?? ""),
    order: Number(doc.order ?? 0),
  }));
}

/** Turns "Kids & Toys" into "kids-toys". */
export function slugifyCategoryName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
