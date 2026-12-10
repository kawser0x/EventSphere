"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { OrganizerNavigation } from "@/features/organizers/organizer-navigation";
import { Brand } from "./brand";
import { AccountIdentity, Navbar, type NavbarAccount } from "./navbar";
import { ThemeToggle } from "./theme-toggle";

const organizerPath = "/dashboard/organizer";

function OrganizerHeader({ account }: { account: NavbarAccount }) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  function closeAccountMenu() {
    if (disclosure.current) disclosure.current.open = false;
  }

  return (
    <header className="sticky top-0 z-20 h-[var(--workspace-header-height)] shrink-0 border-b border-line bg-surface">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <Brand />
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <Link href={`${organizerPath}/ai-ask`} className="hidden min-h-10 items-center rounded-md px-2 text-sm font-medium outline-offset-2 hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest sm:inline-flex">
            AI Ask
          </Link>
          <ThemeToggle />
          <details
            ref={disclosure}
            className="relative min-w-0"
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.open = false;
                summary.current?.focus();
              }
            }}
          >
            <summary
              ref={summary}
              aria-label={`Account menu for ${account.firstName}`}
              className="flex min-h-11 cursor-pointer list-none items-center rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest [&::-webkit-details-marker]:hidden"
            >
              <AccountIdentity account={account} />
            </summary>
            <div className="absolute top-full right-0 mt-1 grid w-48 gap-2 rounded-xl border border-line bg-surface p-2 shadow-md shadow-brand-shadow/10">
              <Link href={`${organizerPath}/account`}
                onClick={closeAccountMenu}
                className="rounded-lg px-3 py-2 text-sm font-medium outline-offset-2 hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest">Account settings</Link>
              <Link href={`${organizerPath}/ai-ask`} onClick={closeAccountMenu}
                className="rounded-lg px-3 py-2 text-sm font-medium outline-offset-2 hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest sm:hidden">AI Ask</Link>
              <div className="border-t border-line px-2 py-1.5"><SignOutButton /></div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFrame({ account, organizer, footer, children }: {
  account: NavbarAccount | null;
  organizer: boolean;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const organizerWorkspace = organizer && (pathname === organizerPath || pathname.startsWith(`${organizerPath}/`));

  if (organizerWorkspace && account) {
    return (
      <div className="flex flex-1 flex-col [--workspace-header-height:3.75rem]">
        <OrganizerHeader key={pathname} account={account} />
        <div className="grid flex-1 items-start bg-workspace lg:grid-cols-[14rem_minmax(0,1fr)]">
          <OrganizerNavigation pathname={pathname} />
          <div className="mx-auto w-full min-w-0 max-w-[1220px] space-y-4 px-4 py-4 sm:px-6 sm:py-5">
            <OrganizerNavigation key={pathname} pathname={pathname} mobile />
            <main id="main-content" tabIndex={-1} className="min-w-0 scroll-mt-20">
              {children}
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar account={account} />
      <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-24">
        {children}
      </main>
      {footer}
    </>
  );
}
