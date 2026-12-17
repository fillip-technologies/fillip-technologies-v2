import { z } from "zod";
import { findBlogPost, setBlogPublished } from "@/server/content/blog-registry";
import {
  fail,
  json,
  readBody,
  revalidateBlog,
  toApiPost,
  withBlogApi,
} from "@/server/integrations/blogs-api";

// POST /api/integrations/blogs/:slug/publish — { "published": true | false }
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.strictObject({ published: z.boolean() });

export function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  return withBlogApi(request, async () => {
    const body = await readBody(request, schema);
    if ("error" in body) return body.error;

    const { slug } = await params;
    if (!(await setBlogPublished(slug, body.data.published))) return fail(404, "Unknown blog post.");
    revalidateBlog(slug);

    const post = await findBlogPost(slug);
    return json({ ok: true, post: post && toApiPost(post) });
  });
}
