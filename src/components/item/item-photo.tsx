"use client";

import { CldImage } from "next-cloudinary";
import { ImageOff } from "lucide-react";
import type { ItemImage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ItemPhotoProps {
  image: ItemImage | undefined;
  alt: string;
  /** Square crop for cards/thumbnails; "contain" keeps the whole photo for the gallery. */
  fit?: "square" | "contain";
  sizes: string;
  preload?: boolean;
  className?: string;
}

/** A Cloudinary-optimised photo (auto format, quality and size), or a placeholder when missing. */
export function ItemPhoto({ image, alt, fit = "square", sizes, preload, className }: ItemPhotoProps) {
  if (!image) {
    return (
      <div className={cn("flex aspect-square items-center justify-center bg-muted text-muted-foreground", className)}>
        <ImageOff className="size-8" aria-hidden />
        <span className="sr-only">No photo</span>
      </div>
    );
  }

  // Without a cloud name CldImage throws; show the original file instead of crashing the page.
  if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image.url}
        alt={alt}
        className={cn(fit === "square" ? "aspect-square w-full object-cover" : "h-full w-full object-contain", className)}
      />
    );
  }

  const source = image.publicId || image.url;
  if (fit === "square") {
    return (
      <CldImage
        src={source}
        width={800}
        height={800}
        crop="fill"
        sizes={sizes}
        alt={alt}
        preload={preload}
        className={cn("aspect-square w-full object-cover", className)}
      />
    );
  }
  return (
    <CldImage
      src={source}
      width={image.width ?? 1600}
      height={image.height ?? 1200}
      sizes={sizes}
      alt={alt}
      preload={preload}
      className={cn("h-full w-full object-contain", className)}
    />
  );
}
