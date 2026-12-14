"use client";

import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, Pencil, Trash2, X } from "lucide-react";
import { createCategory, deleteCategory, renameCategory, reorderCategories } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Category } from "@/lib/types";

export function CategoryManager({ categories, itemCountBySlug }: { categories: Category[]; itemCountBySlug: Record<string, number> }) {
  const [createState, createAction, isCreating] = useActionState(createCategory, {});
  const [isPending, startTransition] = useTransition();

  function moveCategory(index: number, direction: -1 | 1) {
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(index + direction, 0, moved);
    startTransition(() => reorderCategories(reordered.map((category) => category.id)));
  }

  return (
    <div className="space-y-6">
      <form action={createAction} className="flex gap-2">
        <Input name="name" placeholder="New category, e.g. Kitchen" required maxLength={60} className="max-w-xs" />
        <Button type="submit" disabled={isCreating}>
          Add
        </Button>
      </form>
      {createState.error && <p className="text-sm text-destructive">{createState.error}</p>}

      {categories.length === 0 ? (
        <p className="text-muted-foreground">No categories yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-background">
          {categories.map((category, index) => (
            <CategoryRow
              key={category.id}
              category={category}
              itemCount={itemCountBySlug[category.slug] ?? 0}
              isFirst={index === 0}
              isLast={index === categories.length - 1}
              isBusy={isPending}
              onMove={(direction) => moveCategory(index, direction)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

interface CategoryRowProps {
  category: Category;
  itemCount: number;
  isFirst: boolean;
  isLast: boolean;
  isBusy: boolean;
  onMove: (direction: -1 | 1) => void;
}

function CategoryRow({ category, itemCount, isFirst, isLast, isBusy, onMove }: CategoryRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [isPending, startTransition] = useTransition();

  function saveName() {
    startTransition(async () => {
      const result = await renameCategory(category.id, name);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setIsEditing(false);
    });
  }

  function removeCategory() {
    const warning = itemCount > 0 ? ` It will be removed from ${itemCount} item(s).` : "";
    if (!window.confirm(`Delete “${category.name}”?${warning}`)) return;
    startTransition(() => deleteCategory(category.id));
  }

  return (
    <li className="flex items-center gap-2 px-3 py-2">
      <div className="flex flex-col">
        <Button type="button" variant="ghost" size="icon-xs" aria-label="Move up" disabled={isFirst || isBusy} onClick={() => onMove(-1)}>
          <ArrowUp />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" aria-label="Move down" disabled={isLast || isBusy} onClick={() => onMove(1)}>
          <ArrowDown />
        </Button>
      </div>

      {isEditing ? (
        <form
          className="flex flex-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            saveName();
          }}
        >
          <Input value={name} onChange={(event) => setName(event.target.value)} autoFocus className="max-w-xs" />
          <Button type="submit" size="icon-sm" aria-label="Save" disabled={isPending}>
            <Check />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Cancel"
            onClick={() => {
              setName(category.name);
              setIsEditing(false);
            }}
          >
            <X />
          </Button>
        </form>
      ) : (
        <div className="flex-1">
          <span className="font-medium">{category.name}</span>{" "}
          <span className="text-sm text-muted-foreground">
            · {itemCount} item{itemCount === 1 ? "" : "s"}
          </span>
        </div>
      )}

      {!isEditing && (
        <>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Rename ${category.name}`} onClick={() => setIsEditing(true)}>
            <Pencil />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${category.name}`} disabled={isPending} onClick={removeCategory}>
            <Trash2 />
          </Button>
        </>
      )}
    </li>
  );
}
