import Link from "next/link";
import type { PostSummary } from "@/features/blogs/data";
import { formatEventDate } from "@/features/events/catalog";

export function BlogPostCard({ post }: { post: PostSummary }) {
  const characters = Array.from(post.excerpt);
  const excerpt = characters.length > 240
    ? `${characters.slice(0, 240).join("").trimEnd()}…`
    : post.excerpt;

  return (
    <Link
      href={`/blogs/${post.id}`}
      className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 outline-offset-4 transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-forest sm:p-6"
    >
      <p className="wrap-anywhere text-xs leading-relaxed text-moss">
        {post.author_name} · <time dateTime={post.created_at}>{formatEventDate(post.created_at)}</time>
      </p>
      <h3 className="mt-2 wrap-anywhere text-xl font-semibold leading-snug tracking-tight group-hover:underline group-hover:underline-offset-4">
        {post.title}
      </h3>
      <p className="mt-2 mb-4 line-clamp-3 wrap-anywhere text-sm leading-relaxed text-moss">{excerpt}</p>
      <p className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-xs font-medium text-moss">
        {post.comment_count} {post.comment_count === 1 ? "comment" : "comments"}
        <span aria-hidden="true" className="text-base text-forest">→</span>
      </p>
    </Link>
  );
}
