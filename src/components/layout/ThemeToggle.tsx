"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Choice } from "@/components/ui/Choice";

type Mode = "light" | "dark" | "system";
const KEY = "hanterill-theme";
const EVENT = "hanterill-theme-change";
const order: Mode[] = ["system", "light", "dark"];
const MODE_KEY: Record<Mode, "appearanceSystem" | "appearanceLight" | "appearanceDark"> = {
  system: "appearanceSystem",
  light: "appearanceLight",
  dark: "appearanceDark",
};

function read(): Mode {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : "system";
  } catch {
    return "system";
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function apply(mode: Mode) {
  const root = document.documentElement;
  // Dark <-> light is the largest brightness change in the product. Flip every
  // colour token in one frame and it reads as a flash; a short cross-fade of
  // the colour properties only (never layout, never transform) reads as the
  // panel lighting up. Dropped entirely under reduced motion by globals.css.
  root.setAttribute("data-theme-switching", "");
  window.setTimeout(() => root.removeAttribute("data-theme-switching"), 260);

  if (mode === "system") {
    root.removeAttribute("data-theme");
    try {
      localStorage.removeItem(KEY);
    } catch {}
  } else {
    root.setAttribute("data-theme", mode);
    try {
      localStorage.setItem(KEY, mode);
    } catch {}
  }
  window.dispatchEvent(new Event(EVENT));
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, read, () => "system" as Mode);
  const t = useTranslations("common");

  const cycle = useCallback(() => {
    apply(order[(order.indexOf(mode) + 1) % order.length]);
  }, [mode]);

  const word = t(MODE_KEY[mode]);
  const label = t("appearanceAria", { mode: word });

  // A text button, as the app's header sets Settings: the word is the
  // current appearance, activating it steps System -> Light -> Dark.
  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={label}
      title={label}
      className="press inline-flex h-11 min-w-[4.5rem] items-center justify-center px-2 text-[length:var(--text-body)] font-medium text-text-muted transition-colors hover:text-text-primary"
    >
      {word}
    </button>
  );
}

/** The footer's Appearance row: System, Light, Dark, with the gliding underline. */
export function AppearanceChoice({ label }: { label: string }) {
  const mode = useSyncExternalStore(subscribe, read, () => "system" as Mode);
  const t = useTranslations("common");
  return (
    <Choice
      kind="toggle"
      label={label}
      value={mode}
      onChange={(m) => apply(m)}
      options={order.map((m) => ({ id: m, label: t(MODE_KEY[m]) }))}
      className="gap-4"
    />
  );
}
