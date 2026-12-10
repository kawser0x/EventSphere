import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { blogPageNumber, listBlogPosts } from "@/features/blogs/data";
import { formatEventDate } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "Blogs | EventSphere",
  description: "Event stories and planning advice from the EventSphere community in Bangladesh.",
};

export default async function BlogsPage({ searchParams }: PageProps<"/blogs">) {
  const page = blogPageNumber((await searchParams).page);
  const [session, posts] = await Promise.all([getSession(), listBlogPosts(page).catch(() => null)]);
  const writeHref = session ? "/blogs/new" : "/login?returnTo=%2Fblogs%2Fnew";

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
      <header className="grid overflow-hidden rounded-3xl bg-brand-deep text-on-brand md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="p-6 sm:p-9 lg:p-11">
          <h1 className="text-4xl font-semibold tracking-[-0.055em] sm:text-5xl">Blogs</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-on-brand/85 sm:text-base">
            Share event stories, practical planning tips, and ideas from across Bangladesh.
          </p>
          <Link href={writeHref} className="mt-5 inline-flex items-center gap-3 rounded-full bg-citrus px-4 py-2.5 text-sm font-semibold text-on-citrus outline-offset-4 hover:bg-citrus-hover focus-visible:outline-2 focus-visible:outline-citrus">
            Write a post <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="relative min-h-36 bg-brand sm:min-h-46">
          <Image src="/images/events/heritage-walk.webp" alt="" fill sizes="(max-width: 767px) 100vw, 520px" className="object-cover object-center" />
        </div>
      </header>

      <section className="mt-7 sm:mt-9" aria-labelledby="latest-blog-posts">
        <h2 id="latest-blog-posts" className="text-2xl font-semibold tracking-tight">Latest posts</h2>
        {!posts ? (
          <p role="alert" className="mt-4 rounded-2xl border border-line bg-surface p-5 text-sm text-danger">We couldn’t load the posts. Refresh to try again.</p>
        ) : posts.data.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-line bg-surface px-5 py-8 sm:px-7">
            <p className="font-semibold">No posts yet</p>
            <p className="mt-1 text-sm text-moss">Be the first to share an event story or a planning tip.</p>
          </div>
        ) : (
          <>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {posts.data.map((post) => {
                const preview = Array.from(post.excerpt);
                const excerpt = preview.length > 240 ? `${preview.slice(0, 240).join("").trimEnd()}…` : post.excerpt;
                return (
                  <li key={post.id} className="min-w-0">
                    <Link href={`/blogs/${post.id}`}
                      className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 outline-offset-4 transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-forest sm:p-6">
                      <p className="wrap-anywhere text-xs leading-relaxed text-moss">{post.author_name} · <time dateTime={post.created_at}>{formatEventDate(post.created_at)}</time></p>
                      <h3 className="mt-2 wrap-anywhere text-xl font-semibold leading-snug tracking-tight group-hover:underline group-hover:underline-offset-4">{post.title}</h3>
                      <p className="mt-2 mb-4 line-clamp-3 wrap-anywhere text-sm leading-relaxed text-moss">{excerpt}</p>
                      <p className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-xs font-medium text-moss">
                        {post.comment_count} {post.comment_count === 1 ? "comment" : "comments"} <span aria-hidden="true" className="text-base text-forest">→</span>
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5">
              <ListingPaginationNav pagination={posts.meta} href={(number) => `/blogs?page=${number}`} label="Blog pages" />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
