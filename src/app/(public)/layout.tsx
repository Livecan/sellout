import Link from "next/link";
import { CurrencySwitcher } from "@/components/currency/currency-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { siteConfig } from "@/lib/site-config";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            {siteConfig.name}
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <CurrencySwitcher />
          </div>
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
