import { siteConfig } from "@/lib/site-config";
import type { ItemImage } from "@/lib/types";

/**
 * Every photo is shrunk in the browser before upload: at most 1200 px on the longest side, JPEG.
 * That is plenty for this site (cards, detail page, overlay), keeps Cloudinary storage tiny
 * (~150–300 KB a photo) and costs no Cloudinary transformation. Re-encoding also drops the
 * photo's metadata, including the GPS location phones record.
 * Keep in step with the largest width in next.config.ts → images.deviceSizes.
 */
const MAX_EDGE_PX = 1200;
const JPEG_QUALITY = 0.85;
/** Cloudinary's free plan refuses images over 10 MB. */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the photo.");
  // JPEG has no transparency: paint white first, or transparent parts of a pasted screenshot turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  if (!blob) throw new Error("Could not prepare the photo.");
  return blob;
}

/** The shrunk photo, or the original when this browser can't read the format (e.g. HEIC outside Safari). */
async function preparePhoto(file: File): Promise<Blob> {
  try {
    return await shrinkPhoto(file);
  } catch {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(`“${file.name}” is too big and this browser can't shrink it. Save it as JPEG first.`);
    }
    return file;
  }
}

/**
 * Uploads one photo straight from the browser to Cloudinary. The upload is signed by
 * /api/sign-cloudinary-params, which only answers a logged-in admin.
 */
export async function uploadPhotoToCloudinary(file: File): Promise<ItemImage> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY;
  if (!cloudName || !apiKey) throw new Error("Cloudinary is not configured.");

  const paramsToSign = { timestamp: Math.round(Date.now() / 1000), folder: siteConfig.cloudinaryFolder };
  const signResponse = await fetch("/api/sign-cloudinary-params", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paramsToSign }),
  });
  if (!signResponse.ok) throw new Error("Could not authorise the upload. Are you still logged in?");
  const { signature } = (await signResponse.json()) as { signature: string };

  const body = new FormData();
  body.append("file", await preparePhoto(file));
  body.append("api_key", apiKey);
  body.append("timestamp", String(paramsToSign.timestamp));
  body.append("folder", paramsToSign.folder);
  body.append("signature", signature);

  const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body,
  });
  const result = (await uploadResponse.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };
  if (!uploadResponse.ok || !result.secure_url || !result.public_id) {
    throw new Error(result.error?.message ?? `Upload of “${file.name}” failed.`);
  }
  return { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height };
}
