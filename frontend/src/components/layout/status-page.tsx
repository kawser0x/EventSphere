import type { ReactNode } from "react";

export function StatusPage({ code, title, description, children }: {
  code: 401 | 403 | 404 | 500;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="status-title" className="mx-auto flex min-h-[55dvh] w-full max-w-4xl items-center px-4 py-10 sm:px-8 sm:py-16">
      <div className="grid w-full overflow-hidden rounded-3xl border border-line bg-surface shadow-sm shadow-brand-shadow/10 sm:grid-cols-[minmax(8.5rem,0.65fr)_minmax(0,2fr)]">
        <div className="flex items-center bg-brand-deep px-6 py-5 text-citrus sm:justify-center">
          <p className="text-4xl leading-none font-semibold tracking-tight tabular-nums sm:text-5xl">
            <span className="sr-only">Error </span>{code}
          </p>
        </div>
        <div className="min-w-0 px-6 py-7 sm:px-8 sm:py-10">
          <h1 id="status-title" className="text-2xl leading-tight font-semibold tracking-tight text-deep-forest sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-moss sm:text-base">{description}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">{children}</div>
        </div>
      </div>
    </section>
  );
}
