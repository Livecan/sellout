"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import Link from "next/link";
import { saveItem } from "@/app/admin/actions";
import { ImageManager } from "@/components/admin/image-manager";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Category, Item, ItemImage } from "@/lib/types";

interface ItemFormProps {
  /** Omit to create a new item. */
  item?: Item;
  categories: Category[];
}

export function ItemForm({ item, categories }: ItemFormProps) {
  const [state, formAction, isPending] = useActionState(saveItem, {});
  const [images, setImages] = useState<ItemImage[]>(item?.images ?? []);
  const [isBookingRequired, setIsBookingRequired] = useState(item?.bookingRequired ?? false);

  // Submitting via onSubmit (instead of the form `action` prop) stops React from clearing
  // every field when the server returns a validation error.
  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={submitForm} className="space-y-6">
      {item && <input type="hidden" name="id" value={item.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      <Card>
        <CardHeader>
          <CardTitle>Photos</CardTitle>
        </CardHeader>
        <CardContent>
          <ImageManager images={images} onChange={setImages} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" defaultValue={item?.title} required maxLength={200} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={item?.description} rows={6} />
            <p className="text-xs text-muted-foreground">
              Markdown works: **bold**, - bullet lists, [links](https://…).
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="price">Price (EUR)</Label>
              <Input id="price" name="price" type="number" min={0} step="0.01" defaultValue={item?.price} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select name="status" defaultValue={item?.status ?? "available"}>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="booked">Booked</SelectItem>
                  <SelectItem value="sold">Sold</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Switch id="isPrivate" name="isPrivate" defaultChecked={item?.isPrivate ?? false} />
            <div className="space-y-1">
              <Label htmlFor="isPrivate">Private</Label>
              <p className="text-xs text-muted-foreground">
                Only visitors with the current access code (see “Access code” in the menu) can see this item.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Booking & availability</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Switch
              id="bookingRequired"
              name="bookingRequired"
              checked={isBookingRequired}
              onCheckedChange={setIsBookingRequired}
            />
            <Label htmlFor="bookingRequired">Booking required (buyer pays a fee to reserve it)</Label>
          </div>
          {isBookingRequired && (
            <div className="space-y-2 sm:w-1/2">
              <Label htmlFor="bookingFee">Booking fee (EUR)</Label>
              <Input
                id="bookingFee"
                name="bookingFee"
                type="number"
                min={0}
                step="0.01"
                defaultValue={item?.bookingFee ?? undefined}
                required
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="availableFrom">Available from (optional)</Label>
              <Input id="availableFrom" name="availableFrom" type="date" defaultValue={item?.availableFrom ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="availableNote">Availability note (optional)</Label>
              <Input
                id="availableNote"
                name="availableNote"
                defaultValue={item?.availableNote}
                placeholder="e.g. from mid-June"
                maxLength={500}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Categories</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No categories yet. <Link href="/admin/categories" className="underline">Create some</Link> first.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {categories.map((category) => (
                <div key={category.id} className="flex items-center gap-2">
                  <Checkbox
                    id={`category-${category.slug}`}
                    name="categories"
                    value={category.slug}
                    defaultChecked={item?.categories.includes(category.slug)}
                  />
                  <Label htmlFor={`category-${category.slug}`}>{category.name}</Label>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : item ? "Save changes" : "Create item"}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
