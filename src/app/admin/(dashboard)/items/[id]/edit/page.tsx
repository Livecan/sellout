import { notFound } from "next/navigation";
import { ItemForm } from "@/components/admin/item-form";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { getItemById } from "@/lib/items";

export default async function EditItemPage({ params }: PageProps<"/admin/items/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const [item, categories] = await Promise.all([getItemById(id), getCategories()]);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Edit “{item.title}”</h1>
      {/* key resets the form state if you navigate between items */}
      <ItemForm key={item.id} item={item} categories={categories} />
    </div>
  );
}
