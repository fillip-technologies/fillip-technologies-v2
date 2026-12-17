import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import sanitizeHtml from "sanitize-html";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { absoluteUrl } from "@/lib/seo/urls";
import type { BlogCmsPost } from "@/server/content/blog-registry";

/**
 * Shared pieces of the blog integration API (/api/integrations/blogs/**), used
 * by external agents to manage posts. Auth is the BLOG_API_KEY shared secret,
 * sent as `Authorization: Bearer <key>` or `x-api-key`. It is independent of
 * the admin session: change or unset it and restart to revoke access.
 */

// Requests per minute per client IP, across the whole blog integration API.
const RATE_LIMIT = 60;
const WINDOW_MS = 60_000;

const HEADERS = { "Cache-Control": "no-store" };

export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...HEADERS, ...headers } });
}

export const fail = (status: number, error: string) => json({ error }, status);

const digest = (value: string) => createHash("sha256").update(value).digest();

function presentedKey(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice("Bearer ".length).trim() || null;
  return request.headers.get("x-api-key")?.trim() || null;
}

/** Error response to send, or null when the request may proceed. Fails closed. */
async function guard(request: Request): Promise<NextResponse | null> {
  const limit = await rateLimit(`blogs-api:${clientIp(request)}`, RATE_LIMIT, WINDOW_MS);
  if (!limit.ok) {
    return json({ error: "Too many requests." }, 429, { "Retry-After": String(limit.retryAfter) });
  }

  const expected = process.env.BLOG_API_KEY;
  if (!expected) return fail(503, "Blog API is not configured.");

  const provided = presentedKey(request);
  if (!provided || !timingSafeEqual(digest(provided), digest(expected))) {
    return fail(401, "Unauthorized");
  }
  return null;
}

/** Run a handler behind the key check, turning unexpected errors into JSON. */
export async function withBlogApi(
  request: Request,
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    return (await guard(request)) ?? (await handler());
  } catch (err) {
    console.error(`${request.method} ${new URL(request.url).pathname} failed:`, err);
    return fail(500, "Internal server error");
  }
}

/* ------------------------------------------------------------------ input -- */

const text = (max: number) => z.string().max(max);

const isoDate = z
  .string()
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Use an ISO date.");

/** Every writable field. Unknown keys are rejected so typos do not pass silently. */
export const postSchema = z.strictObject({
  title: z.string().trim().min(1, "Title is required.").max(300),
  content: text(500_000).optional(),
  excerpt: text(1_000).optional(),
  featuredImage: text(2_000)
    .refine((v) => v === "" || /^(https:\/\/|\/(?!\/))/.test(v), "Use an https URL.")
    .optional(),
  author: text(200).optional(),
  category: text(200).optional(),
  tags: z.union([z.array(text(100)).max(50), text(2_000)]).optional(),
  readingTime: text(50).optional(),
  publishedAt: isoDate.optional(),
  updatedAt: isoDate.optional(),
  seoTitle: text(300).optional(),
  seoDescription: text(1_000).optional(),
  seoKeywords: text(2_000).optional(),
});

/** Parse and validate the JSON body. Returns the data or the error response. */
export async function readBody<T extends z.ZodType>(
  request: Request,
  schema: T
): Promise<{ data: z.infer<T> } | { error: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { error: fail(400, "Invalid JSON.") };
  }
  const parsed = schema.safeParse(body);
  if (parsed.success) return { data: parsed.data };
  const message = parsed.error.issues
    .map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message))
    .join("; ");
  return { error: fail(422, message) };
}

/**
 * Strip scripts, event handlers, iframes, inline styles and unsafe URL schemes.
 * Post content is rendered as raw HTML, so API input must never be trusted.
 */
export function cleanContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "strong", "b", "em", "i", "u", "s",
      "sub", "sup", "ul", "ol", "li", "blockquote", "pre", "code", "a", "img", "figure",
      "figcaption", "table", "caption", "thead", "tbody", "tfoot", "tr", "th", "td",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      th: ["colspan", "rowspan", "scope"],
      td: ["colspan", "rowspan"],
      h1: ["id"], h2: ["id"], h3: ["id"], h4: ["id"], h5: ["id"], h6: ["id"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
  });
}

/* ----------------------------------------------------------------- output -- */

export function toApiPost(post: BlogCmsPost) {
  const { id: _id, sortOrder: _sortOrder, ...rest } = post;
  return { ...rest, url: absoluteUrl(`/blog/${post.slug}`) };
}

export function revalidateBlog(slug: string): void {
  for (const path of ["/", "/blog", `/blog/${slug}`, "/sitemap.xml", "/admin/cms/blogs"]) {
    revalidatePath(path);
  }
  revalidatePath(`/admin/cms/blogs/${slug}`);
}
