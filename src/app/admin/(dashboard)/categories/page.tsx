import { CategoryManager } from "@/components/admin/category-manager";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { getAllItems } from "@/lib/items";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const [categories, items] = await Promise.all([getCategories(), getAllItems()]);

  const itemCountBySlug: Record<string, number> = {};
  for (const item of items) {
    for (const slug of item.categories) itemCountBySlug[slug] = (itemCountBySlug[slug] ?? 0) + 1;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Categories</h1>
        <p className="text-sm text-muted-foreground">
          The order here is the order of the filter chips on the home page. An item can be in several categories.
        </p>
      </div>
      <CategoryManager categories={categories} itemCountBySlug={itemCountBySlug} />
    </div>
  );
}
