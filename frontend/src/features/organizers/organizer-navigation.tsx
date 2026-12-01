"use client";

import { useSyncExternalStore } from "react";

const sections = [
  { id: "overview", name: "Overview" },
  { id: "listings", name: "Listings" },
  { id: "verification", name: "Verification" },
  { id: "business-profile", name: "Business profile" },
  { id: "account-profile", name: "Account" },
] as const;

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function OrganizerNavigation({ approved, mobile = false }: { approved: boolean; mobile?: boolean }) {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "");
  const items = sections.filter(({ id }) => id !== "business-profile" || approved);
  const current = items.find(({ id }) => hash === `#${id}`)?.id ?? "overview";

  return (
    <nav aria-label="Organizer dashboard sections"
      className={mobile ? "flex flex-wrap gap-1.5" : "grid gap-1"}>
      {items.map(({ id, name }) => (
        <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined}
          className={`flex items-center gap-3 rounded-lg font-medium outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-forest ${mobile ? "px-3 py-2 text-xs sm:text-sm" : "px-3 py-2.5 text-sm"} ${
            current === id ? "bg-[#e3eddc] text-deep-forest" : "text-moss hover:bg-cream-shade hover:text-forest"
          }`}>
          {!mobile && <span aria-hidden="true" className={`size-1.5 rounded-full ${current === id ? "bg-forest" : "bg-sage"}`} />}
          {name}
        </a>
      ))}
    </nav>
  );
}
