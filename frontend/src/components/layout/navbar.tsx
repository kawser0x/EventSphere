"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { profilePhoto } from "@/features/auth/profile-photo";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";

const pageLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/recommendations", label: "AI ask" },
  { href: "/blogs", label: "Blogs" },
];

const linkStyles =
  "rounded-md text-sm font-medium text-moss outline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-forest aria-[current=page]:text-forest aria-[current=page]:underline aria-[current=page]:underline-offset-8";

const accountLinkStyles =
  "w-fit items-center gap-2.5 rounded-full bg-citrus px-4 py-2.5 text-sm font-semibold text-on-citrus outline-offset-4 transition-colors hover:bg-citrus-hover focus-visible:outline-2 focus-visible:outline-forest";

export type NavbarAccount = { firstName: string; image?: string | null };

export function AccountIdentity({ account }: { account: NavbarAccount }) {
  const photo = profilePhoto(account.image);
  const [failedPhoto, setFailedPhoto] = useState<string>();

  return (
    <span className="flex min-w-0 items-center gap-1.5 rounded-full bg-cream-shade p-1 pr-2 text-sm font-semibold text-forest sm:gap-2.5 sm:pr-3">
      <span aria-hidden="true" className="relative grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-xs text-on-brand sm:size-8">
        {(Array.from(account.firstName)[0] ?? "A").toUpperCase()}
        {photo && failedPhoto !== photo && (
          <Image src={photo} alt="" width={32} height={32} unoptimized referrerPolicy="no-referrer"
            onError={() => setFailedPhoto(photo)} className="absolute inset-0 size-full object-cover" />
        )}
      </span>
      <span className="truncate" title={account.firstName}>{account.firstName}</span>
    </span>
  );
}

export function Navbar({ account }: { account: NavbarAccount | null }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const links = account ? [...pageLinks, { href: "/dashboard", label: "Dashboard" }] : pageLinks;

  function currentPage(href: string) {
    const section = href === "/dashboard" || href === "/blogs";
    return pathname === href || (section && pathname.startsWith(`${href}/`)) ? "page" : undefined;
  }

  function closeMenu() {
    setIsOpen(false);
    menuButton.current?.focus();
  }

  return (
    <header
      className="sticky top-0 z-20 border-b border-line bg-cream"
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) closeMenu();
      }}
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-8 lg:px-12">
        <div className="grid h-[4.5rem] grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 md:h-[5rem] md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-3 lg:gap-5">
          <Brand />

          <nav aria-label="Main navigation" className="hidden md:block">
            <ul className="flex items-center gap-4 whitespace-nowrap lg:gap-8">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} aria-current={currentPage(href)} className={linkStyles}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-3">
            <ThemeToggle />
            {account ? <AccountIdentity account={account} /> : (
              <Link href="/login" className={`${accountLinkStyles} hidden whitespace-nowrap md:inline-flex`}>Sign in</Link>
            )}
            <button
              ref={menuButton}
              type="button"
              aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              onClick={() => setIsOpen(!isOpen)}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-forest outline-offset-4 hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest sm:size-11 md:hidden"
            >
              <span aria-hidden="true" className="grid h-4 w-[18px] content-center gap-[5px]">
                <span className={`h-[1.5px] w-full rounded-full bg-current ${isOpen ? "translate-y-[3.25px] rotate-45" : ""}`} />
                <span className={`h-[1.5px] w-full rounded-full bg-current ${isOpen ? "-translate-y-[3.25px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>

        <nav
          id="mobile-navigation"
          aria-label="Main navigation"
          hidden={!isOpen}
          className="border-t border-line pb-5 pt-2 md:hidden"
        >
          <ul className="grid gap-1">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={currentPage(href)}
                  onClick={closeMenu}
                  className={`${linkStyles} block px-2 py-3`}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          {!account && (
            <div className="mt-3 flex">
              <Link href="/login" onClick={closeMenu} className={`${accountLinkStyles} inline-flex`}>Sign in</Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
