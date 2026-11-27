import Link from "next/link";

export function Brand({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="EventSphere home"
      className={`inline-flex w-fit items-center gap-3 rounded-lg font-semibold tracking-tight outline-offset-4 focus-visible:outline-2 ${
        onDark ? "text-cream focus-visible:outline-citrus" : "text-forest focus-visible:outline-forest"
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative grid size-10 shrink-0 place-items-center rounded-[13px] ${
          onDark ? "bg-citrus text-forest" : "bg-forest text-citrus"
        }`}
      >
        <span className="absolute left-2.5 top-2.5 size-4 rounded-full border-[1.5px] border-current" />
        <span className="absolute bottom-2.5 right-2.5 size-4 rounded-full border-[1.5px] border-current" />
      </span>
      <span className="text-[1.3rem] leading-none">EventSphere</span>
    </Link>
  );
}
