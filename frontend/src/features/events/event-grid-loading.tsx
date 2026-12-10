export function EventGridLoading() {
  return (
    <div role="status">
      <span className="sr-only">Loading events…</span>
      <div aria-hidden="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((slot) => (
          <div key={slot} className="overflow-hidden rounded-[1.35rem] border border-line bg-surface">
            <div className="aspect-[16/10] bg-cream-shade motion-safe:animate-pulse" />
            <div className="space-y-3 px-5 py-6">
              <div className="h-3 w-1/3 rounded bg-cream-shade motion-safe:animate-pulse" />
              <div className="h-6 w-3/4 rounded bg-cream-shade motion-safe:animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-cream-shade motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
