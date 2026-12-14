"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  { value: "system", label: "Use system theme", Icon: Monitor },
  { value: "light", label: "Light theme", Icon: Sun },
  { value: "dark", label: "Dark theme", Icon: Moon },
] as const;

const subscribeToNothing = () => () => {};

/** System / light / dark switch. next-themes remembers the choice in localStorage. */
export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  // The stored choice is only known in the browser; highlight nothing during the server render.
  const isInBrowser = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const selected = isInBrowser ? (theme ?? "system") : null;

  return (
    <div role="radiogroup" aria-label="Colour theme" className="inline-flex rounded-lg border bg-background p-0.5">
      {THEME_OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={selected === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
          className={cn(
            "cursor-pointer rounded-md px-2 py-1 transition-colors",
            selected === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" />
        </button>
      ))}
    </div>
  );
}
