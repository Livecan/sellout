import "server-only";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/** Signs upload parameters for the browser upload widget. */
export function signUploadParams(paramsToSign: Record<string, unknown>): string {
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!secret) throw new Error("CLOUDINARY_API_SECRET is not set.");
  return cloudinary.utils.api_sign_request(paramsToSign, secret);
}

/** Deletes images from Cloudinary. Failures are logged, not thrown: a leftover image is harmless. */
export async function deleteCloudinaryImages(publicIds: string[]): Promise<void> {
  const idsToDelete = publicIds.filter(Boolean);
  if (idsToDelete.length === 0) return;
  try {
    await cloudinary.api.delete_resources(idsToDelete);
  } catch (error) {
    console.error("Failed to delete Cloudinary images", idsToDelete, error);
  }
}
