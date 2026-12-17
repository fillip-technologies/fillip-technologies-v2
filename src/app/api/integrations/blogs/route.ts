import { z } from "zod";
import { buildBlogFields } from "@/lib/blog-utils";
import { slugify } from "@/lib/slug";
import { findBlogPost, insertBlogPost, listBlogPostsPage } from "@/server/content/blog-registry";
import {
  cleanContent,
  fail,
  json,
  postSchema,
  readBody,
  revalidateBlog,
  toApiPost,
  withBlogApi,
} from "@/server/integrations/blogs-api";

// GET  /api/integrations/blogs — list posts, drafts included (?page, ?limit, ?published)
// POST /api/integrations/blogs — create a post (draft unless `published: true`)
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// "upload" is a route of its own, so a post with that slug would be unreachable.
const RESERVED_SLUGS = new Set(["upload"]);

const createSchema = postSchema.extend({
  slug: z.string().max(200).optional(),
  published: z.boolean().optional(),
});

export function GET(request: Request) {
  return withBlogApi(request, async () => {
    const params = new URL(request.url).searchParams;
    const limit = Math.min(Math.max(Math.trunc(Number(params.get("limit"))) || 50, 1), 200);
    const page = Math.max(Math.trunc(Number(params.get("page"))) || 1, 1);
    const flag = params.get("published");
    if (flag !== null && flag !== "true" && flag !== "false") {
      return fail(400, "published must be true or false.");
    }

    const { posts, total } = await listBlogPostsPage({
      page,
      limit,
      published: flag === null ? undefined : flag === "true",
    });
    return json({
      ok: true,
      count: posts.length,
      total,
      page,
      limit,
      has_more: page * limit < total,
      posts: posts.map(({ id: _id, sortOrder: _sortOrder, ...post }) => post),
    });
  });
}

export function POST(request: Request) {
  return withBlogApi(request, async () => {
    const body = await readBody(request, createSchema);
    if ("error" in body) return body.error;
    const { slug: requested, published = false, ...data } = body.data;

    const slug = slugify(requested?.trim() ? requested : data.title);
    if (!slug || RESERVED_SLUGS.has(slug)) {
      return fail(422, "Enter a valid slug (letters, numbers, dashes).");
    }
    const conflict = () => fail(409, `A blog with slug "${slug}" already exists.`);
    if (await findBlogPost(slug)) return conflict();

    const now = new Date();
    const fields = buildBlogFields(
      { category: "Blog", ...data, content: cleanContent(data.content ?? "") },
      { publishedAt: now, updatedAt: now }
    );
    try {
      await insertBlogPost(slug, fields.title, fields, published);
    } catch (err) {
      // Two creates raced for the same slug: the unique index rejects one.
      if ((err as { code?: number }).code === 11000) return conflict();
      throw err;
    }
    revalidateBlog(slug);

    const post = await findBlogPost(slug);
    return json({ ok: true, post: post && toApiPost(post) }, 201);
  });
}
