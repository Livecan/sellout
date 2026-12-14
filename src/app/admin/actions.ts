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
import { splitCategoryList } from "@/lib/item-json";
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
    categories: z.array(z.string().trim().min(1).max(60, "A category name can be at most 60 characters.")).max(20),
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
    categories: splitCategoryList(String(formData.get("categories") ?? "")),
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
