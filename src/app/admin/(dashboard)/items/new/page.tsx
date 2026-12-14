import { ItemForm } from "@/components/admin/item-form";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/categories";

export default async function NewItemPage() {
  await requireAdmin();
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Add item</h1>
      <ItemForm categories={categories} />
    </div>
  );
}
