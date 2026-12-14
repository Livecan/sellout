/** Static site settings. Contact details come from the environment (see .env.example). */
export const siteConfig = {
  name: "Sellout",
  tagline: "Have a look around.",
  /** Public URL used in WhatsApp messages and links. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://sellout.livecan.sk",
  /** WhatsApp number in international format, digits only. Empty hides the WhatsApp buttons. */
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
  /** Cloudinary folder that new uploads go into. */
  cloudinaryFolder: "sellout",
} as const;

/** Builds a wa.me link that opens WhatsApp with a pre-filled message, or null when no number is set. */
export function buildWhatsAppLink(message?: string): string | null {
  if (!siteConfig.whatsappNumber) return null;
  const base = `https://wa.me/${siteConfig.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function buildItemUrl(itemId: string): string {
  return `${siteConfig.url}/items/${itemId}`;
}
