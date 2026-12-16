import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "gcj-theme";
const EVENT = "gcj-theme";
const QUERY = "(prefers-color-scheme: dark)";

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia(QUERY).matches ? "dark" : "light";
}

/** The pre-paint script in index.html has already decided; trust the DOM. */
function currentTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.dataset.theme;
  if (attr === "dark" || attr === "light") return attr;
  return storedTheme() ?? systemTheme();
}

function applyTheme(theme: Theme, persist: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* storage can be blocked; the session still switches */
    }
  }

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === "light" ? "#FAFAFA" : "#050505";
}

function broadcast(theme: Theme) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<Theme>(EVENT, { detail: theme }));
}

/**
 * Two explicit themes, resolved from localStorage or the OS preference.
 * Every mounted switch stays in sync through a document-level event.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => currentTheme());

  useEffect(() => {
    // Sync once on mount in case the pre-paint script and React disagree
    setThemeState(currentTheme());

    const onChange = (event: Event) => {
      const next = (event as CustomEvent<Theme>).detail;
      setThemeState(next === "dark" ? "dark" : "light");
    };
    window.addEventListener(EVENT, onChange);

    // Follow the OS only while the visitor has not chosen a theme.
    const media = window.matchMedia(QUERY);
    const onSystemChange = () => {
      if (storedTheme()) return;
      const next: Theme = media.matches ? "dark" : "light";
      applyTheme(next, false);
      broadcast(next);
    };
    media.addEventListener("change", onSystemChange);

    return () => {
      window.removeEventListener(EVENT, onChange);
      media.removeEventListener("change", onSystemChange);
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    applyTheme(next, true);
    broadcast(next);
  }, []);

  const toggle = useCallback(() => {
    const next: Theme = currentTheme() === "light" ? "dark" : "light";
    setThemeState(next);
    applyTheme(next, true);
    broadcast(next);
  }, []);

  return { theme, setTheme, toggle };
}