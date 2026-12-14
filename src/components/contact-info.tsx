import Markdown from "react-markdown";
import { cn } from "@/lib/utils";

/**
 * The CONTACT_INFO text from the environment, rendered as Markdown:
 * **bold**, *italic*, [links](https://…), and # / ## / ### for larger text.
 * Every line break in the text is kept as a line break on the page.
 */
export function ContactInfo({ className }: { className?: string }) {
  const contactInfo = process.env.CONTACT_INFO?.trim();
  if (!contactInfo) return null;

  // Markdown joins single lines into one paragraph; a trailing double space keeps each line break.
  const withLineBreaks = contactInfo.replace(/\r\n/g, "\n").replace(/\n/g, "  \n");

  return (
    <div
      className={cn(
        "space-y-1 text-sm text-muted-foreground",
        "[&_a]:underline [&_a]:hover:text-foreground [&_strong]:text-foreground",
        "[&_h1]:text-xl [&_h1]:font-semibold [&_h1]:text-foreground",
        "[&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground",
        "[&_h3]:text-base [&_h3]:font-medium [&_h3]:text-foreground",
        className,
      )}
    >
      <Markdown>{withLineBreaks}</Markdown>
    </div>
  );
}
