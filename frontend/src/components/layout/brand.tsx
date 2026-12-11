import Image from "next/image";
import Link from "next/link";

export function Brand({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="EventSphere home"
      className={`inline-flex w-fit items-center gap-2 rounded-lg font-semibold tracking-tight outline-offset-4 focus-visible:outline-2 sm:gap-3 ${
        onDark ? "text-on-brand focus-visible:outline-citrus" : "text-forest focus-visible:outline-forest"
      }`}
    >
      <Image
        src="/images/eventsphere-mark.png"
        alt=""
        width={40}
        height={40}
        className="size-10 shrink-0"
        unoptimized
      />
      <span className="text-lg leading-none sm:text-[1.3rem]">EventSphere</span>
    </Link>
  );
}
