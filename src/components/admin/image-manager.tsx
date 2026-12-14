"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/tooltip";
import { ItemPhoto } from "@/components/item/item-photo";
import { isCloudinaryConfigured } from "@/lib/cloudinary-config";
import type { ItemImage } from "@/lib/types";

interface ImageManagerProps {
  images: ItemImage[];
  onChange: (updater: (images: ItemImage[]) => ItemImage[]) => void;
  /** Uploads the chosen photo files and adds them after the current ones. */
  onAddFiles: (files: File[]) => void;
  /** How many photos are still uploading. */
  uploadingCount: number;
}

function moveImage(images: ItemImage[], fromIndex: number, toIndex: number): ItemImage[] {
  const reordered = [...images];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);
  return reordered;
}

/**
 * Add, reorder and remove photos. The first photo is the cover shown in the item grid.
 * Pasting and dropping photos is handled by the surrounding form; this offers the file picker.
 */
export function ImageManager({ images, onChange, onAddFiles, uploadingCount }: ImageManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((image, index) => (
          <div key={image.publicId || image.url} className="group relative overflow-hidden rounded-lg border bg-muted">
            <ItemPhoto image={image} alt={`Photo ${index + 1}`} sizes="200px" />
            {index === 0 && (
              <span className="absolute top-1 left-1 rounded bg-primary px-1.5 py-0.5 text-xs text-primary-foreground">
                Cover
              </span>
            )}
            <Hint label="Remove photo">
              <Button
                type="button"
                size="icon-xs"
                variant="secondary"
                className="absolute top-1 right-1"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => onChange((current) => current.filter((_, i) => i !== index))}
              >
                <X />
              </Button>
            </Hint>
            <div className="absolute inset-x-1 bottom-1 flex justify-between">
              <Hint label="Move left">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="secondary"
                  aria-label="Move left"
                  disabled={index === 0}
                  onClick={() => onChange((current) => moveImage(current, index, index - 1))}
                >
                  <ChevronLeft />
                </Button>
              </Hint>
              {index !== 0 && (
                <Hint label="Make this the cover photo">
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() => onChange((current) => moveImage(current, index, 0))}
                  >
                    <Star /> Cover
                  </Button>
                </Hint>
              )}
              <Hint label="Move right">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="secondary"
                  aria-label="Move right"
                  disabled={index === images.length - 1}
                  onClick={() => onChange((current) => moveImage(current, index, index + 1))}
                >
                  <ChevronRight />
                </Button>
              </Hint>
            </div>
          </div>
        ))}
        {Array.from({ length: uploadingCount }, (_, index) => (
          <div
            key={`uploading-${index}`}
            className="flex aspect-square items-center justify-center rounded-lg border bg-muted text-muted-foreground"
          >
            <Loader2 className="size-6 animate-spin" aria-label="Uploading" />
          </div>
        ))}
      </div>

      {isCloudinaryConfigured() ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
            <ImagePlus /> Add photos
          </Button>
          <p className="text-sm text-muted-foreground">…or paste (Ctrl+V) or drop photos anywhere on this page.</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              onAddFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </div>
      ) : (
        <p className="rounded-md border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 p-3 text-sm">
          Photo upload is off: set <code>NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME</code>,{" "}
          <code>NEXT_PUBLIC_CLOUDINARY_API_KEY</code> and <code>CLOUDINARY_API_SECRET</code> in your <code>.env</code>, then
          restart the dev server.
        </p>
      )}
    </div>
  );
}
