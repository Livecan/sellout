/** Static site settings. Change these in one place. */
export const siteConfig = {
  name: "Sellout",
  tagline: "Have a look around.",
  /** Public URL used in WhatsApp messages and links. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://sellout.livecan.sk",
  /** WhatsApp number in international format, digits only (no +, spaces or leading zeros). */
  whatsappNumber: "421908057127",
  /** Cloudinary folder that new uploads go into. */
  cloudinaryFolder: "sellout",
} as const;

/** Builds a wa.me link that opens WhatsApp with a pre-filled message. */
export function buildWhatsAppLink(message?: string): string {
  const base = `https://wa.me/${siteConfig.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function buildItemUrl(itemId: string): string {
  return `${siteConfig.url}/items/${itemId}`;
}
