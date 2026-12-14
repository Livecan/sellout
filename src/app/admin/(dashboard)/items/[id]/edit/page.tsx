import { notFound } from "next/navigation";
import { ItemForm } from "@/components/admin/item-form";
import { requireAdmin } from "@/lib/auth";
import { collectCategoryNames } from "@/lib/categories";
import { getAllItems, getItemById } from "@/lib/items";

export default async function EditItemPage({ params }: PageProps<"/admin/items/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const [item, allItems] = await Promise.all([getItemById(id), getAllItems()]);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Edit “{item.title}”</h1>
      {/*
        Next.js keeps visited pages mounted (React <Activity>) and restores their state on return.
        Keying on updatedAt rebuilds the form from the saved data after every save, while unsaved
        edits survive leaving and coming back.
      */}
      <ItemForm key={`${item.id}:${item.updatedAt}`} item={item} existingCategories={collectCategoryNames(allItems)} />
    </div>
  );
}
