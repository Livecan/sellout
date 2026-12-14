"use client";

import { useEffect, useRef, type KeyboardEvent, type TouchEvent } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ItemPhoto } from "@/components/item/item-photo";
import type { ItemImage } from "@/lib/types";
import { cn } from "@/lib/utils";

const SWIPE_THRESHOLD_PX = 50;

interface PhotoLightboxProps {
  images: ItemImage[];
  title: string;
  /** The photo shown, or null when the overlay is closed. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

/**
 * Full-screen photo viewer. Wide screens: the photo in the middle, thumbnails in a column on the right.
 * Phones: the photo fills the screen, thumbnails scroll in a row underneath, and you swipe between photos.
 */
export function PhotoLightbox({ images, title, index, onIndexChange }: PhotoLightboxProps) {
  const touchStartX = useRef<number | null>(null);
  const thumbnailRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isOpen = index !== null && images.length > 0;
  const currentIndex = Math.min(index ?? 0, images.length - 1);
  const hasSeveral = images.length > 1;

  function show(nextIndex: number) {
    onIndexChange((nextIndex + images.length) % images.length);
  }

  useEffect(() => {
    if (isOpen) thumbnailRefs.current[currentIndex]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [isOpen, currentIndex]);

  function handleKeyDown(event: KeyboardEvent) {
    if (!hasSeveral) return;
    if (event.key === "ArrowLeft") show(currentIndex - 1);
    if (event.key === "ArrowRight") show(currentIndex + 1);
  }

  function handleTouchEnd(event: TouchEvent) {
    if (touchStartX.current === null || !hasSeveral) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) < SWIPE_THRESHOLD_PX) return;
    show(distance > 0 ? currentIndex - 1 : currentIndex + 1);
  }

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && onIndexChange(null)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/95 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onKeyDown={handleKeyDown}
          className="fixed inset-0 z-50 flex flex-col text-white outline-none md:flex-row"
        >
          <DialogPrimitive.Title className="sr-only">Photos of {title}</DialogPrimitive.Title>

          <div
            className="relative flex min-h-0 flex-1 items-center justify-center p-2 pt-14 md:p-6 md:pt-16"
            onTouchStart={(event) => (touchStartX.current = event.touches[0].clientX)}
            onTouchEnd={handleTouchEnd}
          >
            <div className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 py-3">
              <p className="min-w-0 flex-1 truncate text-sm text-white/80">
                {hasSeveral && <span className="mr-2 tabular-nums">{currentIndex + 1} / {images.length}</span>}
                {title}
              </p>
              <DialogPrimitive.Close
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                aria-label="Close"
              >
                <X className="size-5" />
              </DialogPrimitive.Close>
            </div>

            {isOpen && (
              <ItemPhoto
                key={images[currentIndex].publicId || images[currentIndex].url}
                image={images[currentIndex]}
                alt={`${title}, photo ${currentIndex + 1}`}
                fit="contain"
                sizes="100vw"
                preload
                className="max-h-full select-none"
              />
            )}

            {hasSeveral && (
              <>
                <NavigationButton direction="previous" onClick={() => show(currentIndex - 1)} />
                <NavigationButton direction="next" onClick={() => show(currentIndex + 1)} />
              </>
            )}
          </div>

          {hasSeveral && (
            <div
              className="flex shrink-0 gap-2 overflow-x-auto p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:w-32 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:p-3 lg:w-36"
              role="group"
              aria-label="All photos"
            >
              {images.map((image, imageIndex) => (
                <button
                  key={image.publicId || image.url}
                  ref={(element) => {
                    thumbnailRefs.current[imageIndex] = element;
                  }}
                  type="button"
                  onClick={() => show(imageIndex)}
                  aria-label={`Show photo ${imageIndex + 1}`}
                  aria-current={imageIndex === currentIndex}
                  className={cn(
                    "w-16 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 md:w-full",
                    imageIndex === currentIndex ? "border-white" : "border-transparent opacity-60 hover:opacity-100",
                  )}
                >
                  <ItemPhoto image={image} alt="" sizes="144px" />
                </button>
              ))}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function NavigationButton({ direction, onClick }: { direction: "previous" | "next"; onClick: () => void }) {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === "previous" ? "Previous photo" : "Next photo"}
      className={cn(
        // Hidden on phones, where you swipe instead.
        "absolute top-1/2 hidden size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:flex",
        direction === "previous" ? "left-3" : "right-3",
      )}
    >
      <Icon className="size-7" />
    </button>
  );
}
