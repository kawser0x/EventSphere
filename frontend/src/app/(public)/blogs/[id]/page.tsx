import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogCommentForm } from "@/features/blogs/comment-form";
import { blogPageNumber, getBlogPost } from "@/features/blogs/data";
import { BlogPostActions } from "@/features/blogs/post-actions";
import { formatEventDate } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import { apiUrl } from "@/lib/api-url";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Blog post | EventSphere" };

export default async function BlogPostPage({ params, searchParams }: PageProps<"/blogs/[id]">) {
  const { id } = await params;
  if (!/^[1-9][0-9]{0,19}$/.test(id)) notFound();

  const page = blogPageNumber((await searchParams).page);
  const [session, result] = await Promise.all([getSession(), getBlogPost(id, page).catch(() => undefined)]);
  if (result === null) notFound();
  const post = result?.data;
  const canEdit = session?.user.id === post?.author_id && Boolean(session);
  const canDelete = canEdit || session?.user.role === "admin";
  const apiBase = apiUrl("").href;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8 sm:py-12">
      <Link href="/blogs" className="inline-flex items-center gap-2 rounded-sm text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
        <span aria-hidden="true">←</span> Back to blogs
      </Link>
      {!post || !result ? (
        <h1 className="rounded-2xl border border-line bg-surface p-5 text-base font-semibold text-danger">We couldn’t load this post. Refresh to try again.</h1>
      ) : (
        <>
          <article aria-labelledby="blog-title" className="space-y-5 rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 sm:p-8">
            <header className="border-b border-line pb-5">
              <p className="wrap-anywhere text-sm text-moss">{post.author_name} · <time dateTime={post.created_at}>{formatEventDate(post.created_at)}</time></p>
              <h1 id="blog-title" className="mt-2 wrap-anywhere text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">{post.title}</h1>
            </header>
            <p className="whitespace-pre-wrap wrap-anywhere text-base leading-[1.8] text-forest">{post.body}</p>
            {canDelete && <BlogPostActions apiBase={apiBase} canEdit={canEdit}
              post={{ id: post.id, title: canEdit ? post.title : "", body: canEdit ? post.body : "", revision: post.revision }} />}
          </article>

          <section id="comments" tabIndex={-1} aria-labelledby="blog-comments-title" className="scroll-mt-24 rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 sm:p-8">
            <h2 id="blog-comments-title" className="text-xl font-semibold tracking-tight">Comments <span className="text-base font-medium text-moss">({result.comments.meta.total})</span></h2>
            <div className="mt-4">
              {session ? <BlogCommentForm apiBase={apiBase} postId={id} page={result.comments.meta.page} /> : (
                <Link href={`/login?returnTo=${encodeURIComponent(`/blogs/${id}#comments`)}`} className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
                  Sign in to comment
                </Link>
              )}
            </div>
            {result.comments.data.length === 0 ? (
              <p className="mt-5 border-t border-line pt-4 text-sm text-moss">No comments yet.</p>
            ) : (
              <ul className="mt-5 divide-y divide-line border-t border-line">
                {result.comments.data.map((comment) => (
                  <li key={comment.id} className="py-4 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="wrap-anywhere text-sm font-semibold">{comment.author_name}</p>
                      <time dateTime={comment.created_at} className="text-xs text-moss">{formatEventDate(comment.created_at)}</time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed">{comment.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5">
              <ListingPaginationNav pagination={result.comments.meta} href={(number) => `/blogs/${id}?page=${number}#comments`} label="Comment pages" />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
