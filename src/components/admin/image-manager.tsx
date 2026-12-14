"use client";

import { CldUploadWidget, type CloudinaryUploadWidgetInfo } from "next-cloudinary";
import { ChevronLeft, ChevronRight, ImagePlus, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ItemPhoto } from "@/components/item/item-photo";
import { isCloudinaryConfigured } from "@/lib/cloudinary-config";
import { siteConfig } from "@/lib/site-config";
import type { ItemImage } from "@/lib/types";

interface ImageManagerProps {
  images: ItemImage[];
  onChange: (updater: (images: ItemImage[]) => ItemImage[]) => void;
}

function moveImage(images: ItemImage[], fromIndex: number, toIndex: number): ItemImage[] {
  const reordered = [...images];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);
  return reordered;
}

/** Upload, reorder and remove photos. The first photo is the cover shown in the item grid. */
export function ImageManager({ images, onChange }: ImageManagerProps) {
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
            <div className="absolute inset-x-1 bottom-1 flex justify-between">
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
              {index !== 0 && (
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  onClick={() => onChange((current) => moveImage(current, index, 0))}
                >
                  <Star /> Cover
                </Button>
              )}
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
            </div>
          </div>
        ))}
      </div>

      {isCloudinaryConfigured() ? (
      <CldUploadWidget
        signatureEndpoint="/api/sign-cloudinary-params"
        options={{
          folder: siteConfig.cloudinaryFolder,
          multiple: true,
          maxFiles: 20,
          sources: ["local", "camera", "url"],
          resourceType: "image",
        }}
        onSuccess={(result) => {
          const info = result.info as CloudinaryUploadWidgetInfo | undefined;
          if (!info || typeof info === "string") return;
          onChange((current) => [
            ...current,
            { url: info.secure_url, publicId: info.public_id, width: info.width, height: info.height },
          ]);
        }}
      >
        {({ open }) => (
          <Button type="button" variant="outline" onClick={() => open()}>
            <ImagePlus /> Add photos
          </Button>
        )}
      </CldUploadWidget>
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
