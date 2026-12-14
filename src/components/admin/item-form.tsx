"use client";

import { startTransition, useActionState, useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { saveItem } from "@/app/admin/actions";
import { ImageManager } from "@/components/admin/image-manager";
import { JsonImportCard } from "@/components/admin/json-import-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { uploadPhotoToCloudinary } from "@/lib/cloudinary-upload";
import { parseItemJson, splitCategoryList, type ItemDraft } from "@/lib/item-json";
import { isItemStatus, type Item, type ItemImage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ItemFormProps {
  /** Omit to create a new item. */
  item?: Item;
  /** Category names already used by other items, offered as suggestions. */
  existingCategories: string[];
}

function isJsonFile(file: File): boolean {
  return file.type === "application/json" || file.name.toLowerCase().endsWith(".json");
}

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

/** Reads what is currently typed in the form, so an import only replaces the fields the JSON contains. */
function readDraftFromForm(form: HTMLFormElement): Partial<ItemDraft> {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "");
  const status = text("status");
  return {
    title: text("title"),
    description: text("description"),
    price: text("price") === "" ? undefined : Number(text("price")),
    bookingRequired: data.get("bookingRequired") === "on",
    bookingFee: text("bookingFee") === "" ? null : Number(text("bookingFee")),
    categories: splitCategoryList(text("categories")),
    availableFrom: text("availableFrom") || null,
    availableNote: text("availableNote"),
    status: isItemStatus(status) ? status : "available",
    isPrivate: data.get("isPrivate") === "on",
  };
}

export function ItemForm({ item, existingCategories }: ItemFormProps) {
  const isCreating = !item;
  const [state, formAction, isPending] = useActionState(saveItem, {});
  const [images, setImages] = useState<ItemImage[]>(item?.images ?? []);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [draft, setDraft] = useState<Partial<ItemDraft>>(item ?? {});
  // Changing this remounts the fields so they pick up an imported draft.
  const [draftVersion, setDraftVersion] = useState(0);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function addPhotoFiles(files: File[]) {
    const photoFiles = files.filter((file) => file.type.startsWith("image/"));
    if (photoFiles.length === 0) return;
    setUploadingCount((count) => count + photoFiles.length);
    // Upload in parallel, but keep the order the photos were chosen in.
    const results = await Promise.allSettled(
      photoFiles.map((file) => uploadPhotoToCloudinary(file).finally(() => setUploadingCount((count) => count - 1))),
    );
    const uploaded = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
    setImages((current) => [...current, ...uploaded]);
    for (const result of results) {
      if (result.status === "rejected") toast.error(String(result.reason?.message ?? result.reason));
    }
  }

  function importJsonText(text: string): boolean {
    try {
      const { draft: imported, unknownFields } = parseItemJson(text);
      const current = formRef.current ? readDraftFromForm(formRef.current) : {};
      setDraft({ ...current, ...imported });
      setDraftVersion((version) => version + 1);
      toast.success(
        unknownFields.length > 0
          ? `Form filled in. Skipped unknown fields: ${unknownFields.join(", ")}.`
          : "Form filled in. Check it, add photos, then save.",
      );
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
      return false;
    }
  }

  async function importJsonFile(file: File) {
    importJsonText(await file.text());
  }

  /** Photos go to the photo list; a .json file (only when creating) fills in the form. */
  function handleFiles(files: File[]) {
    const jsonFile = files.find(isJsonFile);
    if (jsonFile && isCreating) void importJsonFile(jsonFile);
    void addPhotoFiles(files);
  }

  // Paste anywhere on the page: photos are uploaded; JSON text (outside a text field) fills in the form.
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length > 0) {
      event.preventDefault();
      handleFiles(files);
      return;
    }
    const text = event.clipboardData?.getData("text") ?? "";
    if (isCreating && !isEditableTarget(event.target) && /^\s*[[{]/.test(text)) {
      event.preventDefault();
      importJsonText(text);
    }
  });

  // Dropping files anywhere on the page works too, so the browser doesn't open them instead.
  const onDragOver = useEffectEvent((event: DragEvent) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    setIsDraggingFiles(true);
  });
  const onDragLeave = useEffectEvent((event: DragEvent) => {
    if (event.relatedTarget === null) setIsDraggingFiles(false);
  });
  const onDrop = useEffectEvent((event: DragEvent) => {
    setIsDraggingFiles(false);
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length === 0) return;
    event.preventDefault();
    handleFiles(files);
  });

  useEffect(() => {
    const listeners = { paste: onPaste, dragover: onDragOver, dragleave: onDragLeave, drop: onDrop } as const;
    for (const [type, listener] of Object.entries(listeners)) document.addEventListener(type, listener as EventListener);
    return () => {
      for (const [type, listener] of Object.entries(listeners)) document.removeEventListener(type, listener as EventListener);
    };
  }, []);

  // Submitting via onSubmit (instead of the form `action` prop) stops React from clearing
  // every field when the server returns a validation error.
  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploadingCount > 0) {
      toast.error("Wait until the photos have finished uploading.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className="space-y-6">
      {isDraggingFiles && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center border-4 border-dashed border-primary bg-background/80 text-lg font-medium">
          {isCreating ? "Drop photos or a JSON file" : "Drop photos"}
        </div>
      )}

      {isCreating && (
        <JsonImportCard existingCategories={existingCategories} onImportText={importJsonText} onImportFile={importJsonFile} />
      )}

      <form ref={formRef} onSubmit={submitForm} className="space-y-6">
        {item && <input type="hidden" name="id" value={item.id} />}
        <input type="hidden" name="images" value={JSON.stringify(images)} />

        <Card>
          <CardHeader>
            <CardTitle>Photos</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageManager images={images} onChange={setImages} onAddFiles={handleFiles} uploadingCount={uploadingCount} />
          </CardContent>
        </Card>

        <ItemFields key={draftVersion} defaults={draft} existingCategories={existingCategories} />

        {/* Stays at the bottom of the screen while scrolling, so saving never needs a scroll to the end. */}
        <div className="sticky bottom-0 z-10 -mx-4 space-y-2 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:mx-0 sm:rounded-t-lg sm:border-x">
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={isPending || uploadingCount > 0}>
              {isPending ? "Saving…" : uploadingCount > 0 ? "Uploading photos…" : item ? "Save changes" : "Create item"}
            </Button>
            <Button asChild variant="ghost">
              <Link href="/admin">Cancel</Link>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

interface ItemFieldsProps {
  defaults: Partial<ItemDraft>;
  existingCategories: string[];
}

function ItemFields({ defaults, existingCategories }: ItemFieldsProps) {
  const [isBookingRequired, setIsBookingRequired] = useState(defaults.bookingRequired ?? false);
  const [categoryText, setCategoryText] = useState((defaults.categories ?? []).join(", "));
  const chosenCategories = splitCategoryList(categoryText);
  const chosenLowercase = new Set(chosenCategories.map((name) => name.toLowerCase()));

  function toggleCategory(name: string) {
    const next = chosenLowercase.has(name.toLowerCase())
      ? chosenCategories.filter((chosen) => chosen.toLowerCase() !== name.toLowerCase())
      : [...chosenCategories, name];
    setCategoryText(next.join(", "));
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" defaultValue={defaults.title} required maxLength={200} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea id="description" name="description" defaultValue={defaults.description} rows={6} />
            <p className="text-xs text-muted-foreground">
              Markdown works: **bold**, - bullet lists, [links](https://…).
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="price">Price (EUR)</Label>
              <Input id="price" name="price" type="number" min={0} step="0.01" defaultValue={defaults.price} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select name="status" defaultValue={defaults.status ?? "available"}>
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
            <Switch id="isPrivate" name="isPrivate" defaultChecked={defaults.isPrivate ?? false} />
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
                defaultValue={defaults.bookingFee ?? undefined}
                required
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="availableFrom">Available from (optional)</Label>
              <Input id="availableFrom" name="availableFrom" type="date" defaultValue={defaults.availableFrom ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="availableNote">Availability note (optional)</Label>
              <Input
                id="availableNote"
                name="availableNote"
                defaultValue={defaults.availableNote}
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
        <CardContent className="space-y-3">
          <Input
            id="categories"
            name="categories"
            value={categoryText}
            onChange={(event) => setCategoryText(event.target.value)}
            placeholder="e.g. Furniture, Kids"
            aria-describedby="categories-help"
          />
          <p id="categories-help" className="text-xs text-muted-foreground">
            Separate names with commas. A new name creates a new filter on the home page.
          </p>
          {existingCategories.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Categories already in use">
              {existingCategories.map((name) => {
                const isChosen = chosenLowercase.has(name.toLowerCase());
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={isChosen}
                    onClick={() => toggleCategory(name)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors",
                      isChosen ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent",
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
