import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppLink } from "@/lib/site-config";
import { cn } from "@/lib/utils";

interface WhatsAppButtonProps {
  message?: string;
  label?: string;
  size?: "default" | "sm" | "lg";
  className?: string;
}

/** Opens WhatsApp with a pre-filled message. Renders nothing when NEXT_PUBLIC_WHATSAPP_NUMBER is not set. */
export function WhatsAppButton({ message, label = "Message me on WhatsApp", size = "default", className }: WhatsAppButtonProps) {
  const link = buildWhatsAppLink(message);
  if (!link) return null;
  return (
    <Button asChild size={size} className={cn("bg-[#25D366] text-white hover:bg-[#1ebe5a]", className)}>
      <a href={link} target="_blank" rel="noopener noreferrer">
        <MessageCircle />
        {label}
      </a>
    </Button>
  );
}
