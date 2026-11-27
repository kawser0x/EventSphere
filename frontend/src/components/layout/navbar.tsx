"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Brand } from "./brand";

const pageLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
];

const sectionLinks = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#for-organizers", label: "For organizers" },
];

const linkStyles =
  "rounded-md text-sm font-medium text-moss outline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-forest aria-[current=page]:text-forest aria-[current=page]:underline aria-[current=page]:underline-offset-8";

const categoryLinkStyles =
  "w-fit items-center gap-2.5 rounded-full bg-citrus px-4 py-2.5 text-sm font-semibold text-forest outline-offset-4 transition-colors hover:bg-citrus-hover focus-visible:outline-2 focus-visible:outline-forest";

export function Navbar({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const accountHref = signedIn ? "/dashboard" : "/login";
  const accountLabel = signedIn ? "Dashboard" : "Sign in";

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
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid h-[4.5rem] grid-cols-[1fr_auto] items-center gap-5 md:h-[5rem] md:grid-cols-[1fr_auto_1fr]">
          <Brand />

          <nav aria-label="Main navigation" className="hidden md:block">
            <ul className="flex items-center gap-5 lg:gap-8">
              {pageLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} aria-current={pathname === href ? "page" : undefined} className={linkStyles}>
                    {label}
                  </Link>
                </li>
              ))}
              {sectionLinks.map(({ href, label }) => (
                <li key={href}>
                  <a href={href} className={linkStyles}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hidden items-center justify-end gap-4 md:flex">
            <Link href="/#categories" className={`${linkStyles} hidden whitespace-nowrap lg:block`}>
              Categories
            </Link>
            <Link href={accountHref} className={`${categoryLinkStyles} inline-flex whitespace-nowrap`}>
              {accountLabel}
            </Link>
          </div>

          <button
            ref={menuButton}
            type="button"
            aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsOpen(!isOpen)}
            className="grid size-11 place-items-center rounded-full border border-line text-forest outline-offset-4 hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest md:hidden"
          >
            <span aria-hidden="true" className="grid h-4 w-[18px] content-center gap-[5px]">
              <span className={`h-[1.5px] w-full rounded-full bg-current ${isOpen ? "translate-y-[3.25px] rotate-45" : ""}`} />
              <span className={`h-[1.5px] w-full rounded-full bg-current ${isOpen ? "-translate-y-[3.25px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>

        <nav
          id="mobile-navigation"
          aria-label="Main navigation"
          hidden={!isOpen}
          className="border-t border-line pb-5 pt-2 md:hidden"
        >
          <ul className="grid gap-1">
            {pageLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  onClick={closeMenu}
                  className={`${linkStyles} block px-2 py-3`}
                >
                  {label}
                </Link>
              </li>
            ))}
            {sectionLinks.map(({ href, label }) => (
              <li key={href}>
                <a href={href} onClick={closeMenu} className={`${linkStyles} block px-2 py-3`}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <Link href={accountHref} onClick={closeMenu} className={`${categoryLinkStyles} inline-flex`}>
              {accountLabel}
            </Link>
            <Link href="/#categories" onClick={closeMenu} className={linkStyles}>
              Event categories
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
