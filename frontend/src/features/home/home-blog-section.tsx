import Link from "next/link";
import { Suspense } from "react";
import { BlogPostCard } from "@/features/blogs/blog-post-card";
import { listBlogPosts } from "@/features/blogs/data";

const textLink = "rounded-sm text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4";

async function LatestBlogPosts() {
  const posts = await listBlogPosts("1").catch(() => null);

  if (!posts) {
    return <p className="rounded-2xl border border-line bg-surface p-5 text-sm text-moss">Recent posts are temporarily unavailable.</p>;
  }

  if (posts.data.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <p className="text-sm text-moss">Be the first to share an event story or a planning tip.</p>
        <Link href="/blogs/new" className={textLink}>Write a post <span aria-hidden="true">→</span></Link>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {posts.data.slice(0, 3).map((post) => (
        <li key={post.id} className="min-w-0">
          <BlogPostCard post={post} />
        </li>
      ))}
    </ul>
  );
}

export function HomeBlogSection() {
  return (
    <section aria-labelledby="home-blogs-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 id="home-blogs-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Latest from the blog
        </h2>
        <Link href="/blogs" className={textLink}>View all posts <span aria-hidden="true">→</span></Link>
      </div>
      <div className="mt-5">
        <Suspense fallback={<p role="status" className="text-sm text-moss">Loading recent posts…</p>}>
          <LatestBlogPosts />
        </Suspense>
      </div>
    </section>
  );
}
