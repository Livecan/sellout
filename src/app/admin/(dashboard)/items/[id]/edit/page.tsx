import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Pencil } from "lucide-react";
import { ItemForm } from "@/components/admin/item-form";
import { Button } from "@/components/ui/button";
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
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Pencil className="size-3.5" aria-hidden /> Editing item
          </p>
          <h1 className="text-2xl font-bold break-words">{item.title}</h1>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href={`/items/${item.id}`} target="_blank">
            <ExternalLink /> View on site
          </Link>
        </Button>
      </div>
      {/*
        Next.js keeps visited pages mounted (React <Activity>) and restores their state on return.
        Keying on updatedAt rebuilds the form from the saved data after every save, while unsaved
        edits survive leaving and coming back.
      */}
      <ItemForm key={`${item.id}:${item.updatedAt}`} item={item} existingCategories={collectCategoryNames(allItems)} />
    </div>
  );
}
