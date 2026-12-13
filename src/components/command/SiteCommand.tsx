"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";

/**
 * Site-wide command palette (Ctrl/Cmd+K): pages, vehicles, ECU codes and the
 * docs. This file is the part every page carries: the shortcut, the context
 * and the two buttons. The dialog (cmdk, the lists, the docs index) is a
 * separate chunk, fetched when the pointer reaches a search button or the
 * palette first opens.
 */

type DialogComponent = ComponentType<{ initial: string; onClose: () => void }>;
let dialogPromise: Promise<{ default: DialogComponent }> | null = null;
/** Start fetching the dialog chunk; safe to call any number of times. */
export function loadDialog() {
  dialogPromise ??= import("./CommandDialog");
  return dialogPromise;
}

const subscribe = () => () => {};
const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

type CommandCtx = { open: (query?: string) => void };
const Ctx = createContext<CommandCtx | null>(null);

export function useCommandPalette() {
  return useContext(Ctx);
}

export function CommandProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const [Dialog, setDialog] = useState<DialogComponent | null>(null);
  const prevActive = useRef<HTMLElement | null>(null);

  const openDialog = useCallback((initial?: string) => {
    prevActive.current = document.activeElement as HTMLElement;
    loadDialog().then((m) => setDialog(() => m.default));
    setOpen(initial ?? "");
  }, []);
  const closeDialog = useCallback(() => {
    setOpen(null);
    prevActive.current?.focus();
    prevActive.current = null;
  }, []);

  // Global Ctrl/Cmd+K. The network explorer page owns this shortcut while it
  // is mounted and preventDefaults it; deferred events are already claimed.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        if (e.defaultPrevented) return;
        e.preventDefault();
        if (open !== null) closeDialog();
        else openDialog();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openDialog, closeDialog]);

  const ctxValue = useMemo(() => ({ open: openDialog }), [openDialog]);

  return (
    <Ctx.Provider value={ctxValue}>
      {children}
      {open !== null && Dialog ? <Dialog initial={open} onClose={closeDialog} /> : null}
    </Ctx.Provider>
  );
}

/** The Docs-page search field: a trigger for the site-wide palette. */
export function CommandTrigger() {
  const ctx = useContext(Ctx);
  const tsearch = useTranslations("docs");
  const mac = useSyncExternalStore(subscribe, isMac, () => false);
  return (
    <button
      type="button"
      onClick={() => ctx?.open()}
      onPointerEnter={() => void loadDialog()}
      onFocus={() => void loadDialog()}
      className="press flex min-h-11 w-full items-center gap-2 border border-line-strong bg-surface px-3 py-2 text-left text-[length:var(--text-ui)] text-text-muted transition-colors hover:border-text-primary hover:text-text-primary"
    >
      <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
      <span className="flex-1">{tsearch("searchPlaceholder")}</span>
      <kbd className="border border-line px-1.5 py-0.5 text-[length:var(--text-micro)]">
        {mac ? "⌘" : "Ctrl"} K
      </kbd>
    </button>
  );
}

/** Compact header affordance for the same palette — visible at every width. */
export function CommandKButton() {
  const ctx = useContext(Ctx);
  const t = useTranslations("command");
  const mac = useSyncExternalStore(subscribe, isMac, () => false);
  return (
    <button
      type="button"
      onClick={() => ctx?.open()}
      onPointerEnter={() => void loadDialog()}
      onFocus={() => void loadDialog()}
      aria-label={t("label")}
      className="press inline-flex h-11 items-center gap-2 px-2 text-[length:var(--text-body)] font-medium text-text-muted transition-colors hover:text-text-primary"
    >
      {t("button")}
      <kbd className="hidden font-sans text-[length:var(--text-meta)] font-normal md:inline">
        {mac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}
