import Link from "next/link";
import { ContactInfo } from "@/components/contact-info";
import { CurrencySwitcher } from "@/components/currency/currency-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { siteConfig } from "@/lib/site-config";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Not sticky: the contact text can span several lines and would cover too much of a phone screen. */}
      <header className="border-b bg-background">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[auto_1fr_auto]">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            {siteConfig.name}
          </Link>
          <div className="flex items-center gap-2 md:order-last">
            <ThemeSwitcher />
            <CurrencySwitcher />
          </div>
          <ContactInfo className="col-span-full md:col-span-1 md:text-right" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
          <p>Interested in something? Get in touch — I reply quickly.</p>
          <WhatsAppButton size="sm" message="Hi, I saw your items for sale." />
        </div>
      </footer>
    </>
  );
}
