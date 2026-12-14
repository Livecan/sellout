// One-off: items used to store category slugs ("kids-toys") pointing at the `categories`
// collection. Now they store the names themselves ("Kids & Toys"). This rewrites every item,
// then drops the `categories` collection.
//
// Preview:  node --env-file=.env scripts/migrate-categories.mjs
// Apply:    node --env-file=.env scripts/migrate-categories.mjs --apply
import { MongoClient } from "mongodb";

const shouldApply = process.argv.includes("--apply");
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set. Pass your env file with --env-file.");

const client = new MongoClient(uri);
try {
  const db = client.db(process.env.MONGODB_DB ?? "sellout");
  const categories = await db.collection("categories").find().toArray();
  const nameBySlug = new Map(categories.map((category) => [String(category.slug), String(category.name ?? category.slug)]));
  console.log(`Found ${categories.length} categories.`);

  const items = await db.collection("items").find({ categories: { $exists: true, $ne: [] } }).toArray();
  let changedCount = 0;
  for (const item of items) {
    const before = (item.categories ?? []).map(String);
    const after = [...new Set(before.map((slug) => nameBySlug.get(slug) ?? slug))];
    if (JSON.stringify(before) === JSON.stringify(after)) continue;
    changedCount += 1;
    console.log(`${item.title}: ${before.join(", ")}  →  ${after.join(", ")}`);
    if (shouldApply) await db.collection("items").updateOne({ _id: item._id }, { $set: { categories: after } });
  }
  console.log(`${changedCount} of ${items.length} items ${shouldApply ? "updated" : "would change"}.`);

  if (shouldApply && categories.length > 0) {
    await db.collection("categories").drop();
    console.log("Dropped the categories collection.");
  }
  if (!shouldApply) console.log("Nothing written. Run again with --apply to save.");
} finally {
  await client.close();
}
