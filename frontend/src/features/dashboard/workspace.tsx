import Link from "next/link";
import { SignOutButton } from "@/features/auth/sign-out-button";

export function WorkspaceHeader({ title, name, email }: { title: string; name: string; email: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-3xl bg-brand px-6 py-7 text-white sm:px-8 sm:py-9">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 wrap-anywhere text-sm text-white/85">{name} <span className="mx-1 text-white/60">·</span> {email}</p>
      </div>
      <div className="text-forest"><SignOutButton /></div>
    </header>
  );
}

export type WorkspaceLink = { label: string; href: string; count?: number; description: string };

export function WorkspaceLinks({ label, links }: { label: string; links: WorkspaceLink[] }) {
  return (
    <nav aria-label={label} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {links.map((link) => (
        <Link key={link.href} href={link.href} className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 outline-offset-4 hover:border-sage focus-visible:outline-2 focus-visible:outline-forest">
          <span className="flex items-center justify-between gap-2 text-sm font-semibold">
            {link.label}<span aria-hidden="true" className="text-lg leading-none text-moss group-hover:text-forest">↗</span>
          </span>
          {link.count !== undefined && <span className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{link.count.toLocaleString("en-BD")}</span>}
          <span className={`${link.count === undefined ? "mt-3" : "mt-1"} text-sm text-moss`}>{link.description}</span>
        </Link>
      ))}
    </nav>
  );
}
