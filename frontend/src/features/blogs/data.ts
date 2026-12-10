import "server-only";

import type { ListingPagination } from "@/features/events/management";
import { apiUrl } from "@/lib/api-url";

type Page<T> = { data: T[]; meta: ListingPagination };
export type PostSummary = { id: string; author_name: string; title: string; excerpt: string; created_at: string; comment_count: number };
type Post = { id: string; author_id: string; author_name: string; title: string; body: string; created_at: string; revision: number };
type Comment = { id: string; author_name: string; body: string; created_at: string };

export function blogPageNumber(value: unknown) {
  return typeof value === "string" && /^[1-9][0-9]{0,8}$/.test(value) ? value : "1";
}

async function request(path: string, page: string) {
  return fetch(apiUrl(path, new URLSearchParams({ page })), {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });
}

export async function listBlogPosts(page: string): Promise<Page<PostSummary>> {
  const response = await request("blogs", page);
  if (!response.ok) throw new Error(`Blogs returned HTTP ${response.status}`);
  return response.json();
}

export async function getBlogPost(id: string, page: string): Promise<{ data: Post; comments: Page<Comment> } | null> {
  const response = await request(`blogs/${id}`, page);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Blog post returned HTTP ${response.status}`);
  return response.json();
}
