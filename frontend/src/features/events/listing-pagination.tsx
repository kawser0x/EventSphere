import Link from "next/link";
import type { ListingPagination } from "./management";

export function ListingPaginationNav({ pagination, href, label = "Listing pages" }: {
  pagination: ListingPagination; href: (page: number) => string; label?: string;
}) {
  const { page, total_pages: totalPages } = pagination;
  if (totalPages < 2) return null;

  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-4 border-t border-line px-5 py-4 text-sm">
      {page > 1 && <Link href={href(page - 1)} className="underline underline-offset-4">Previous</Link>}
      <span>Page {page} of {totalPages}</span>
      {page < totalPages && <Link href={href(page + 1)} className="underline underline-offset-4">Next</Link>}
    </nav>
  );
}
