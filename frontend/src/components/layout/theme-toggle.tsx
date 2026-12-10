"use client";

import { useSyncExternalStore } from "react";
import { themeStorageKey } from "@/lib/theme";

const themeChange = "eventsphere:theme";
const darkPreference = "(prefers-color-scheme: dark)";

function isDark() {
  const preference = document.documentElement.dataset.theme;
  return preference === "dark" || (preference !== "light" && window.matchMedia(darkPreference).matches);
}

function subscribe(onChange: () => void) {
  const system = window.matchMedia(darkPreference);
  function syncStorage(event: StorageEvent) {
    if (event.key !== themeStorageKey && event.key !== null) return;
    const theme = event.newValue;
    if (theme === "light" || theme === "dark") {
      document.documentElement.dataset.theme = theme;
    } else {
      delete document.documentElement.dataset.theme;
    }
    onChange();
  }

  system.addEventListener("change", onChange);
  window.addEventListener(themeChange, onChange);
  window.addEventListener("storage", syncStorage);
  return () => {
    system.removeEventListener("change", onChange);
    window.removeEventListener(themeChange, onChange);
    window.removeEventListener("storage", syncStorage);
  };
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    const theme = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch {
      // Keep the switch usable for the current page when storage is unavailable.
    }
    window.dispatchEvent(new Event(themeChange));
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggle}
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-surface text-forest outline-offset-2 transition-colors hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest sm:size-10"
    >
      <span aria-hidden="true" className="text-[1.2rem] leading-none">{dark ? "☀︎" : "☾"}</span>
    </button>
  );
}
