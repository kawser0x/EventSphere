import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPageNumber, type PostSummary } from "@/features/blogs/data";
import { formatEventDate } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import type { ListingPagination } from "@/features/events/management";
import { organizerSaveClass } from "@/features/organizers/form-styles";
import { fetchAccountData } from "@/lib/api-profile";
import { isAccountRole, requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Blog posts | EventSphere" };

type Author = { id: string; author_name: string; post_count: number; latest_post_id: string; latest_post_title: string };
type Page<T> = { data: T[]; meta: ListingPagination };

const panel = "rounded-2xl border border-line bg-surface shadow-sm shadow-brand-shadow/5";
const number = new Intl.NumberFormat("en-BD");
const textLink = "rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4";

function Totals({ values }: { values: { label: string; count: number }[] }) {
  return (
    <dl aria-label="Blog totals" className="flex flex-wrap gap-3">
      {values.map(({ label, count }) => (
        <div key={label} className={`${panel} min-w-36 px-5 py-4`}>
          <dt className="text-sm font-medium text-moss">{label}</dt>
          <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{number.format(count)}</dd>
        </div>
      ))}
    </dl>
  );
}

async function OwnPosts({ query, href, showTotal }: { query: URLSearchParams; href: string; showTotal: boolean }) {
  const posts = await fetchAccountData<Page<PostSummary>>("blogs/me", query).catch(() => null);
  if (!posts) return <p role="alert" className={`${panel} p-5 text-sm text-danger`}>We couldn’t load your posts. Refresh to try again.</p>;

  return (
    <>
      {showTotal && <Totals values={[{ label: "Published posts", count: posts.meta.total }]} />}
      <section aria-labelledby="your-posts" className={panel}>
        <h2 id="your-posts" className="border-b border-line px-5 py-4 text-lg font-semibold">Your posts</h2>
        {posts.data.length === 0 ? <p className="p-5 text-sm text-moss">You haven’t published a post yet.</p> : (
          <ul className="divide-y divide-line">
            {posts.data.map((post) => (
              <li key={post.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-4">
                <div className="min-w-0">
                  <Link href={`/blogs/${post.id}`} className={`wrap-anywhere ${textLink}`}>{post.title}</Link>
                  <time dateTime={post.created_at} className="mt-1 block text-xs text-moss">{formatEventDate(post.created_at)}</time>
                </div>
                <span className="text-sm text-moss">{number.format(post.comment_count)} {post.comment_count === 1 ? "comment" : "comments"}</span>
              </li>
            ))}
          </ul>
        )}
        <ListingPaginationNav pagination={posts.meta} href={(page) => `${href}?page=${page}`} label="Your blog pages" />
      </section>
    </>
  );
}

async function AuthorCounts({ query }: { query: URLSearchParams }) {
  const report = await fetchAccountData<Page<Author> & { total_posts: number }>("admin/blogs/authors", query).catch(() => null);
  if (!report) return <p role="alert" className={`${panel} p-5 text-sm text-danger`}>We couldn’t load the author counts. Refresh to try again.</p>;

  return (
    <>
      <Totals values={[{ label: "Published posts", count: report.total_posts }, { label: "Publishing authors", count: report.meta.total }]} />
      <section aria-labelledby="posts-by-author" className={panel}>
        <h2 id="posts-by-author" className="border-b border-line px-5 py-4 text-lg font-semibold">Posts by author</h2>
        {report.data.length === 0 ? <p className="p-5 text-sm text-moss">No posts have been published yet.</p> : (
          <table className="w-full table-fixed text-left text-sm">
            <thead className="border-b border-line text-moss">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Author</th>
                <th scope="col" className="w-26 px-5 py-3 text-right font-medium sm:w-35">Posts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.data.map((author) => (
                <tr key={author.id}>
                  <th scope="row" className="px-5 py-4">
                    <p className="wrap-anywhere font-semibold">{author.author_name}</p>
                    <Link href={`/blogs/${author.latest_post_id}`} className={`mt-1 inline-block wrap-anywhere text-xs font-medium text-moss ${textLink}`}>{author.latest_post_title}</Link>
                  </th>
                  <td className="px-5 py-4 text-right text-base font-semibold tabular-nums">{number.format(author.post_count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <ListingPaginationNav pagination={report.meta} href={(page) => `/dashboard/admin/blogs?page=${page}`} label="Blog author pages" />
      </section>
    </>
  );
}

export default async function DashboardBlogs({ params, searchParams }: PageProps<"/dashboard/[role]/blogs">) {
  const { role: requestedRole } = await params;
  if (!isAccountRole(requestedRole)) notFound();
  const { role } = await requireDashboardSession(requestedRole);
  const href = `/dashboard/${role}/blogs`;

  const query = new URLSearchParams({ page: blogPageNumber((await searchParams).page) });
  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-7 sm:px-8 sm:py-10">
        <Link href={`/dashboard/${role}`} className={`inline-block text-sm ${textLink}`}>Back to dashboard</Link>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{role === "admin" ? "Blog posts" : "My blog posts"}</h1>
          <Link href="/blogs/new" className={organizerSaveClass}>Write a post</Link>
        </header>
        {role === "admin" ? <AuthorCounts query={query} /> : <OwnPosts query={query} href={href} showTotal={role === "user"} />}
      </div>
    </div>
  );
}
