import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <h1 className="text-4xl font-semibold tracking-tight">Page not found</h1>
      <Link href="/explore" className="mt-5 inline-block rounded-full bg-citrus px-5 py-3 text-sm font-semibold outline-offset-4 hover:bg-citrus-hover focus-visible:outline-2">
        Browse events <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
