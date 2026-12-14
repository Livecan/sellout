"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { deleteItem, setItemStatus } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ITEM_STATUSES, isItemStatus, type ItemStatus } from "@/lib/types";

const STATUS_LABELS: Record<ItemStatus, string> = { available: "Available", booked: "Booked", sold: "Sold" };

export function ItemStatusSelect({ itemId, status }: { itemId: string; status: ItemStatus }) {
  const [isPending, startTransition] = useTransition();

  function changeStatus(newStatus: string) {
    if (!isItemStatus(newStatus)) return;
    startTransition(async () => {
      await setItemStatus(itemId, newStatus);
      toast.success(`Marked as ${STATUS_LABELS[newStatus].toLowerCase()}`);
    });
  }

  return (
    <Select value={status} onValueChange={changeStatus} disabled={isPending}>
      <SelectTrigger size="sm" className="w-32" aria-label="Status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ITEM_STATUSES.map((value) => (
          <SelectItem key={value} value={value}>
            {STATUS_LABELS[value]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function DeleteItemButton({ itemId, title }: { itemId: string; title: string }) {
  const [isPending, startTransition] = useTransition();

  function confirmDelete() {
    startTransition(async () => {
      await deleteItem(itemId);
      toast.success(`Deleted “${title}”`);
    });
  }

  return (
    <AlertDialog>
      <Hint label="Delete">
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${title}`} disabled={isPending}>
            <Trash2 />
          </Button>
        </AlertDialogTrigger>
      </Hint>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the item and its photos for good. To keep it on record, mark it as sold instead.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-white hover:bg-destructive/90">
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
