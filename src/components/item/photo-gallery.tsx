"use client";

import { useState } from "react";
import { ItemPhoto } from "@/components/item/item-photo";
import type { ItemImage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PhotoGallery({ images, title }: { images: ItemImage[]; title: string }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedImage = images[selectedIndex];

  return (
    <div className="space-y-3">
      <div className="aspect-[4/3] overflow-hidden rounded-xl border bg-background">
        {selectedImage ? (
          <a href={selectedImage.url} target="_blank" rel="noopener noreferrer" title="Open full size">
            <ItemPhoto image={selectedImage} alt={title} fit="contain" sizes="(min-width: 1024px) 50vw, 100vw" preload />
          </a>
        ) : (
          <ItemPhoto image={undefined} alt={title} sizes="100vw" className="h-full" />
        )}
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {images.map((image, index) => (
            <button
              key={image.publicId || image.url}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === selectedIndex}
              className={cn(
                "cursor-pointer overflow-hidden rounded-md border-2",
                index === selectedIndex ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <ItemPhoto image={image} alt="" sizes="120px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
