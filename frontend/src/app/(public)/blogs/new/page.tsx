import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BlogPostForm } from "@/features/blogs/post-form";
import { apiUrl } from "@/lib/api-url";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Write a post | EventSphere" };

export default async function NewBlogPage() {
  const session = await getSession();
  if (!session) redirect("/login?returnTo=%2Fblogs%2Fnew");

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <Link href="/blogs" className="rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">Back to blogs</Link>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">Write a post</h1>
      <div className="mt-5 rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 sm:p-7">
        <BlogPostForm apiBase={apiUrl("").href} />
      </div>
    </div>
  );
}
