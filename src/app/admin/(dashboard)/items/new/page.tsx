import { ItemForm } from "@/components/admin/item-form";
import { requireAdmin } from "@/lib/auth";
import { collectCategoryNames } from "@/lib/categories";
import { getAllItems } from "@/lib/items";

export default async function NewItemPage() {
  await requireAdmin();
  const items = await getAllItems();
  // Next.js keeps visited pages mounted (React <Activity>) and restores their state on return.
  // Keyed on the newest item, the form starts blank again after each item is created, instead of
  // showing the last item's fields and photos (saving those again would share the photos between two items).
  const newestCreatedAt = items.reduce((newest, item) => (item.createdAt > newest ? item.createdAt : newest), "");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Add item</h1>
      <ItemForm key={newestCreatedAt} existingCategories={collectCategoryNames(items)} />
    </div>
  );
}
