import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { logOut } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/theme-switcher";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin" className="font-semibold">
            Sellout admin
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/admin" className="text-muted-foreground hover:text-foreground">
              Items
            </Link>
            <Link href="/admin/categories" className="text-muted-foreground hover:text-foreground">
              Categories
            </Link>
            <Link href="/admin/access" className="text-muted-foreground hover:text-foreground">
              Access code
            </Link>
            <Link href="/" target="_blank" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
              View site <ExternalLink className="size-3" />
            </Link>
          </nav>
          <div className="ml-auto">
            <ThemeSwitcher />
          </div>
          <form action={logOut}>
            <Button type="submit" variant="ghost" size="sm">
              <LogOut /> Log out
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {/* Admin pages read the login cookie, so they render per request inside this boundary. */}
        <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>{children}</Suspense>
      </main>
    </>
  );
}
