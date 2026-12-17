import { buildBlogFields, createExcerpt, readingTime } from "@/lib/blog-utils";
import { findBlogPost, patchBlogPost, removeBlogPost } from "@/server/content/blog-registry";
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

// GET    /api/integrations/blogs/:slug — one post
// PATCH  /api/integrations/blogs/:slug — update only the fields sent
// DELETE /api/integrations/blogs/:slug — delete permanently
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ slug: string }> };

const unknownPost = () => fail(404, "Unknown blog post.");

export function GET(request: Request, { params }: Context) {
  return withBlogApi(request, async () => {
    const post = await findBlogPost((await params).slug);
    return post ? json({ ok: true, post: toApiPost(post) }) : unknownPost();
  });
}

export function PATCH(request: Request, { params }: Context) {
  return withBlogApi(request, async () => {
    const body = await readBody(request, postSchema.partial());
    if ("error" in body) return body.error;
    const changes = body.data;
    if (Object.keys(changes).length === 0) return fail(422, "Send at least one field.");

    const { slug } = await params;
    const post = await findBlogPost(slug);
    if (!post) return unknownPost();

    // A stored value that was generated (not written by hand) is left empty
    // here, so it is regenerated from the new title / content / tags.
    const manual = (stored: string, generated: string) => (stored === generated ? "" : stored);
    const data = {
      title: post.title,
      content: post.content,
      excerpt: manual(post.excerpt, createExcerpt(post.content)),
      featuredImage: post.featuredImage,
      author: post.author,
      category: post.category,
      tags: post.tags,
      readingTime: manual(post.readingTime, readingTime(post.content)),
      seoTitle: manual(post.seo.title, post.title),
      seoDescription: manual(post.seo.description, post.excerpt),
      seoKeywords: manual(post.seo.keywords, post.tags.join(", ")),
      ...changes,
      // Only newly sent HTML is sanitised: posts edited in the admin keep theirs.
      ...(changes.content !== undefined && { content: cleanContent(changes.content) }),
    };

    const ok = await patchBlogPost(
      slug,
      buildBlogFields(data, { publishedAt: new Date(post.publishedAt), updatedAt: new Date() })
    );
    if (!ok) return unknownPost();
    revalidateBlog(slug);

    const saved = await findBlogPost(slug);
    return json({ ok: true, post: saved && toApiPost(saved) });
  });
}

export function DELETE(request: Request, { params }: Context) {
  return withBlogApi(request, async () => {
    const { slug } = await params;
    if (!(await removeBlogPost(slug))) return unknownPost();
    revalidateBlog(slug);
    return json({ ok: true, slug });
  });
}
