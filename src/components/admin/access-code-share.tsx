"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Copy, Link as LinkIcon, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface AccessCodeShareProps {
  code: string;
  shareUrl: string;
  /** ISO time when a new code takes over; the page reloads itself then. */
  replacedAt: string;
}

async function copyToClipboard(text: string, confirmation: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(confirmation);
  } catch {
    toast.error("Couldn't copy. Select the text and copy it by hand.");
  }
}

export function AccessCodeShare({ code, shareUrl, replacedAt }: AccessCodeShareProps) {
  const router = useRouter();

  // Show the new code as soon as it starts, even if this tab stays open.
  useEffect(() => {
    const delay = new Date(replacedAt).getTime() - Date.now() + 1000;
    const timer = setTimeout(() => router.refresh(), Math.max(delay, 1000));
    return () => clearTimeout(timer);
  }, [replacedAt, router]);

  const message = `Here's the code to see the private items: ${code}\nOr just open ${shareUrl}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => copyToClipboard(code, "Code copied")}>
        <Copy /> Copy code
      </Button>
      <Button variant="outline" onClick={() => copyToClipboard(shareUrl, "Link copied")}>
        <LinkIcon /> Copy link
      </Button>
      <Button asChild variant="outline">
        {/* No number in the link: WhatsApp asks which chat to send it to. */}
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
          <MessageCircle /> Send on WhatsApp
        </a>
      </Button>
    </div>
  );
}
