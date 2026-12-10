"use client";

import Link from "next/link";
import { useRef } from "react";

const studio = "/dashboard/organizer";
const sections = [
  { path: "", label: "Overview" },
  { path: "/bookings", label: "Bookings" },
  { path: "/events", label: "Listings" },
  { path: "/verification", label: "Verification" },
  { path: "/business-profile", label: "Business profile" },
  { path: "/blogs", label: "Blog posts" },
  { path: "/account", label: "Account" },
];

export function OrganizerNavigation({ pathname, mobile = false }: { pathname: string; mobile?: boolean }) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const current = sections.find(({ path }) => pathname === studio + path || (path && pathname.startsWith(`${studio}${path}/`)));
  const links = (
    <nav aria-label="Organizer dashboard sections" className={mobile ? undefined : "flex min-h-full flex-col"}>
      {!mobile && <p className="px-3 pt-2 pb-3 text-xs font-semibold text-moss">Organizer workspace</p>}
      <ul className={mobile ? "grid gap-1" : "flex flex-1 flex-col gap-1"}>
        {sections.map(({ path, label }) => (
          <li key={path} className={path === "/account" ? `${mobile ? "mt-2" : "mt-auto"} pt-3` : undefined}>
            {path === "/account" && <div aria-hidden="true" className="mb-2 border-t border-line" />}
            <Link
              href={studio + path}
              aria-current={current?.path === path ? "page" : undefined}
              onClick={mobile ? () => { if (disclosure.current) disclosure.current.open = false; } : undefined}
              className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest ${current?.path === path ? "bg-selected text-deep-forest" : "text-moss hover:bg-cream-shade hover:text-forest"}`}
            >
              <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${current?.path === path ? "bg-brand" : "bg-sage"}`} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  return mobile ? (
    <details
      ref={disclosure}
      className="group rounded-xl border border-line bg-surface lg:hidden"
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          summary.current?.focus();
        }
      }}
    >
      <summary ref={summary} className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-3 py-1.5 text-sm outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest [&::-webkit-details-marker]:hidden">
        <span><span className="text-moss">Workspace</span><span aria-hidden="true" className="mx-2 text-moss">/</span><span className="font-semibold">{current?.label ?? "Organizer"}</span></span>
        <span aria-hidden="true" className="mr-1 size-2 -translate-y-0.5 rotate-45 border-r border-b border-current group-open:translate-y-0.5 group-open:rotate-[225deg]" />
      </summary>
      <div className="border-t border-line p-2">{links}</div>
    </details>
  ) : (
    <aside className="workspace-sidebar hidden self-start border-r border-line bg-surface p-3 lg:block">
      {links}
    </aside>
  );
}
