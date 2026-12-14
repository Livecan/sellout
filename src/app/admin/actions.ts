"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { deleteCloudinaryImages } from "@/lib/cloudinary";
import { ITEMS_CACHE_TAG, ITEMS_COLLECTION } from "@/lib/items";
import { CATEGORIES_CACHE_TAG, CATEGORIES_COLLECTION, slugifyCategoryName } from "@/lib/categories";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  createSessionToken,
  isCorrectAdminPassword,
} from "@/lib/session";
import { ITEM_STATUSES, type ItemImage, type ItemStatus } from "@/lib/types";

export interface FormActionState {
  error?: string;
}

// ---------- Login ----------

export async function logIn(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  const password = String(formData.get("password") ?? "");
  if (!(await isCorrectAdminPassword(password))) {
    // Slow down password guessing a little.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Wrong password." };
  }
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  redirect("/admin");
}

export async function logOut(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  redirect("/admin/login");
}

// ---------- Items ----------

const optionalBookingFee = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? null : value),
  z.coerce
    .number({ error: "Booking fee must be a number." })
    .min(0, "Booking fee can't be negative.")
    .nullable(),
);

const itemImageSchema = z.object({
  url: z.url(),
  publicId: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
});

const itemFormSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(200),
    description: z.string().trim().max(10_000),
    price: z.coerce.number({ error: "Price must be a number." }).min(0, "Price can't be negative."),
    bookingRequired: z.boolean(),
    bookingFee: optionalBookingFee,
    categories: z.array(z.string()),
    availableFrom: z.union([z.literal(""), z.iso.date()]),
    availableNote: z.string().trim().max(500),
    status: z.enum(ITEM_STATUSES),
    isPrivate: z.boolean(),
    images: z.array(itemImageSchema),
  })
  .refine((item) => !item.bookingRequired || item.bookingFee !== null, {
    message: "Set a booking fee, or untick “Booking required”.",
  });

function readItemForm(formData: FormData) {
  let images: unknown = [];
  try {
    images = JSON.parse(String(formData.get("images") ?? "[]"));
  } catch {
    // Left as [] — schema validation will accept it and the item simply has no images.
  }
  return itemFormSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    price: formData.get("price") ?? "",
    bookingRequired: formData.get("bookingRequired") === "on",
    bookingFee: formData.get("bookingFee"),
    categories: formData.getAll("categories").map(String),
    availableFrom: formData.get("availableFrom") ?? "",
    availableNote: formData.get("availableNote") ?? "",
    status: formData.get("status") ?? "available",
    isPrivate: formData.get("isPrivate") === "on",
    images,
  });
}

/** Creates a new item, or updates the existing one when the form has an `id`. */
export async function saveItem(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  await requireAdmin();

  const parsed = readItemForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues.map((issue) => issue.message).join(" ") };
  }
  const item = parsed.data;
  const document = {
    ...item,
    bookingFee: item.bookingRequired ? item.bookingFee : null,
    availableFrom: item.availableFrom ? new Date(`${item.availableFrom}T00:00:00Z`) : null,
    updatedAt: new Date(),
  };

  const db = await getDb();
  const items = db.collection(ITEMS_COLLECTION);
  const itemId = String(formData.get("id") ?? "");

  if (itemId) {
    if (!ObjectId.isValid(itemId)) return { error: "Invalid item id." };
    const previous = await items.findOneAndUpdate({ _id: new ObjectId(itemId) }, { $set: document });
    if (!previous) return { error: "This item no longer exists." };
    const keptIds = new Set(item.images.map((image) => image.publicId));
    const removedIds = ((previous.images ?? []) as ItemImage[])
      .map((image) => image.publicId)
      .filter((publicId) => !keptIds.has(publicId));
    await deleteCloudinaryImages(removedIds);
  } else {
    await items.insertOne({ ...document, createdAt: new Date() });
  }

  updateTag(ITEMS_CACHE_TAG);
  redirect("/admin");
}

export async function setItemStatus(itemId: string, status: ItemStatus): Promise<void> {
  await requireAdmin();
  if (!ObjectId.isValid(itemId) || !ITEM_STATUSES.includes(status)) return;
  const db = await getDb();
  await db
    .collection(ITEMS_COLLECTION)
    .updateOne({ _id: new ObjectId(itemId) }, { $set: { status, updatedAt: new Date() } });
  updateTag(ITEMS_CACHE_TAG);
}

export async function deleteItem(itemId: string): Promise<void> {
  await requireAdmin();
  if (!ObjectId.isValid(itemId)) return;
  const db = await getDb();
  const deleted = await db.collection(ITEMS_COLLECTION).findOneAndDelete({ _id: new ObjectId(itemId) });
  await deleteCloudinaryImages(((deleted?.images ?? []) as ItemImage[]).map((image) => image.publicId));
  updateTag(ITEMS_CACHE_TAG);
}

// ---------- Categories ----------

const categoryNameSchema = z.string().trim().min(1, "Name is required.").max(60);

export async function createCategory(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  await requireAdmin();
  const name = categoryNameSchema.safeParse(formData.get("name") ?? "");
  if (!name.success) return { error: name.error.issues[0].message };

  const slug = slugifyCategoryName(name.data);
  if (!slug) return { error: "Use at least one letter or number in the name." };

  const db = await getDb();
  const categories = db.collection(CATEGORIES_COLLECTION);
  if (await categories.findOne({ slug })) return { error: `A category “${name.data}” already exists.` };

  const last = await categories.find().sort({ order: -1 }).limit(1).next();
  await categories.insertOne({ slug, name: name.data, order: Number(last?.order ?? 0) + 1 });
  updateTag(CATEGORIES_CACHE_TAG);
  return {};
}

export async function renameCategory(categoryId: string, newName: string): Promise<FormActionState> {
  await requireAdmin();
  const name = categoryNameSchema.safeParse(newName);
  if (!name.success) return { error: name.error.issues[0].message };
  if (!ObjectId.isValid(categoryId)) return { error: "Invalid category id." };

  const db = await getDb();
  // Only the display name changes; the slug stays, so items keep their category.
  await db.collection(CATEGORIES_COLLECTION).updateOne({ _id: new ObjectId(categoryId) }, { $set: { name: name.data } });
  updateTag(CATEGORIES_CACHE_TAG);
  return {};
}

/** Saves a new display order: the categories get order 1, 2, 3… in the given sequence. */
export async function reorderCategories(categoryIdsInOrder: string[]): Promise<void> {
  await requireAdmin();
  const validIds = categoryIdsInOrder.filter((categoryId) => ObjectId.isValid(categoryId));
  if (validIds.length === 0) return;
  const db = await getDb();
  await db.collection(CATEGORIES_COLLECTION).bulkWrite(
    validIds.map((categoryId, index) => ({
      updateOne: { filter: { _id: new ObjectId(categoryId) }, update: { $set: { order: index + 1 } } },
    })),
  );
  updateTag(CATEGORIES_CACHE_TAG);
}

/** Deletes a category and removes it from every item that had it. */
export async function deleteCategory(categoryId: string): Promise<void> {
  await requireAdmin();
  if (!ObjectId.isValid(categoryId)) return;
  const db = await getDb();
  const deleted = await db.collection(CATEGORIES_COLLECTION).findOneAndDelete({ _id: new ObjectId(categoryId) });
  if (deleted?.slug) {
    await db.collection(ITEMS_COLLECTION).updateMany({ categories: deleted.slug }, { $pull: { categories: deleted.slug } });
  }
  updateTag(CATEGORIES_CACHE_TAG);
  updateTag(ITEMS_CACHE_TAG);
}
