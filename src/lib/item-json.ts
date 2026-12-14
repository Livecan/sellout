import { isItemStatus, type Item } from "@/lib/types";

/** The item fields that can be typed into the form or imported from JSON (everything except photos and timestamps). */
export type ItemDraft = Pick<
  Item,
  | "title"
  | "description"
  | "price"
  | "bookingRequired"
  | "bookingFee"
  | "categories"
  | "availableFrom"
  | "availableNote"
  | "status"
  | "isPrivate"
>;

const DRAFT_FIELDS = new Set<string>([
  "title",
  "description",
  "price",
  "bookingRequired",
  "bookingFee",
  "categories",
  "availableFrom",
  "availableNote",
  "status",
  "isPrivate",
]);

/** Fields a copied MongoDB document has that the import skips without a warning. */
const IGNORED_FIELDS = new Set<string>(["_id", "id", "images", "createdAt", "updatedAt"]);

/** "Furniture, Kids\nGarden" → ["Furniture", "Kids", "Garden"]. Drops empties and repeats (ignoring case). */
export function splitCategoryList(text: string): string[] {
  return dedupeCategories(text.split(/[,\n]/));
}

function dedupeCategories(names: unknown[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of names) {
    const trimmed = String(name ?? "").trim();
    if (!trimmed || seen.has(trimmed.toLowerCase())) continue;
    seen.add(trimmed.toLowerCase());
    result.push(trimmed);
  }
  return result;
}

/** Unwraps MongoDB Extended JSON ({"$date": …}, {"$numberDouble": …}) as copied from Compass or Atlas. */
function unwrapExtendedJson(value: unknown): unknown {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const entries = Object.entries(value);
    if (entries.length === 1 && entries[0][0].startsWith("$")) return unwrapExtendedJson(entries[0][1]);
  }
  return value;
}

function toNumber(value: unknown, fieldName: string): number {
  const parsed = Number(unwrapExtendedJson(value));
  if (value === null || value === "" || !Number.isFinite(parsed)) throw new Error(`"${fieldName}" must be a number.`);
  return parsed;
}

function toBoolean(value: unknown, fieldName: string): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`"${fieldName}" must be true or false.`);
}

/** "2027-01-15", "2027-01-15T00:00:00Z" or {"$date": …} → "2027-01-15"; empty → null. */
function toIsoDateOrNull(value: unknown): string | null {
  const unwrapped = unwrapExtendedJson(value);
  if (unwrapped === null || unwrapped === undefined || unwrapped === "") return null;
  const date = new Date(typeof unwrapped === "number" ? unwrapped : String(unwrapped));
  if (Number.isNaN(date.getTime())) throw new Error(`"availableFrom" must be a date like "2027-01-15".`);
  return date.toISOString().slice(0, 10);
}

export interface ParsedItemJson {
  /** Only the fields present in the JSON. */
  draft: Partial<ItemDraft>;
  /** Fields that were not recognised and therefore skipped. */
  unknownFields: string[];
}

/**
 * Reads one item from JSON text: the same shape as an item document in MongoDB, without photos.
 * Throws an Error with a readable message when the JSON or a field is invalid.
 */
export function parseItemJson(text: string): ParsedItemJson {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`This is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (Array.isArray(parsed)) {
    if (parsed.length !== 1) throw new Error("Paste one item at a time (an object, not a list).");
    parsed = parsed[0];
  }
  if (!parsed || typeof parsed !== "object") throw new Error("Expected one item: a JSON object in { … }.");

  const source = parsed as Record<string, unknown>;
  const draft: Partial<ItemDraft> = {};
  const has = (field: string) => field in source && source[field] !== undefined;

  if (has("title")) draft.title = String(source.title).trim();
  if (has("description")) draft.description = String(source.description ?? "");
  if (has("price")) draft.price = toNumber(source.price, "price");
  if (has("bookingRequired")) draft.bookingRequired = toBoolean(source.bookingRequired, "bookingRequired");
  if (has("bookingFee")) draft.bookingFee = source.bookingFee === null ? null : toNumber(source.bookingFee, "bookingFee");
  if (has("categories")) {
    const categories = source.categories;
    if (typeof categories === "string") draft.categories = splitCategoryList(categories);
    else if (Array.isArray(categories)) draft.categories = dedupeCategories(categories);
    else throw new Error(`"categories" must be a list of names, e.g. ["Furniture", "Kids"].`);
  }
  if (has("availableFrom")) draft.availableFrom = toIsoDateOrNull(source.availableFrom);
  if (has("availableNote")) draft.availableNote = String(source.availableNote ?? "");
  if (has("status")) {
    if (!isItemStatus(source.status)) throw new Error(`"status" must be "available", "booked" or "sold".`);
    draft.status = source.status;
  }
  if (has("isPrivate")) draft.isPrivate = toBoolean(source.isPrivate, "isPrivate");

  const unknownFields = Object.keys(source).filter((field) => !DRAFT_FIELDS.has(field) && !IGNORED_FIELDS.has(field));
  return { draft, unknownFields };
}

/** An example item in the import format. */
export const ITEM_JSON_EXAMPLE = {
  title: "Bentwood armchair, birch, beige cushion",
  description:
    "Comfortable armchair in good condition. Small mark on the left armrest (see photos).\n\n- Width 68 cm, depth 82 cm, height 100 cm\n- Cushion cover is washable",
  price: 45,
  bookingRequired: false,
  bookingFee: null,
  categories: ["Furniture", "Living room"],
  availableFrom: "2027-01-15",
  availableNote: "after we move out",
  status: "available",
  isPrivate: false,
} satisfies ItemDraft;

/** Instructions to paste into an AI chat together with photos or notes, so it answers in the import format. */
export const AI_LISTING_INSTRUCTIONS = `Write a second-hand sale listing for the item I describe or show you.
Answer with one JSON object only, no other text, in exactly this format:

${JSON.stringify(ITEM_JSON_EXAMPLE, null, 2)}

Rules:
- title: short and specific (brand, model, colour, size), at most 200 characters.
- description: optional. Markdown is allowed (**bold**, "- " bullet lists). Mention condition, defects and measurements.
- price: number in EUR, no currency sign.
- bookingRequired: true only if the buyer must pay a fee to reserve it; then bookingFee is a number in EUR, otherwise null.
- categories: a list of short category names. Reuse these when they fit: {{EXISTING_CATEGORIES}}
- availableFrom: "YYYY-MM-DD" or null when available now. availableNote: free text or "".
- status: "available". isPrivate: false.
- Do not include photos, ids or dates other than availableFrom.`;
