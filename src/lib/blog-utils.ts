/** Pure content-processing helpers for blog posts. No side effects, no server-only deps. */

export function textFromHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function createExcerpt(content: string): string {
  const text = textFromHtml(content);
  if (text.length <= 170) return text;
  return `${text.slice(0, 167).replace(/\s+\S*$/, "")}...`;
}

export function readingTime(content: string): string {
  const words = textFromHtml(content).split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 200))} min`;
}

export function parseDate(value: unknown, fallback: Date): Date {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

export type BlogFields = {
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  author: string;
  publishedAt: Date;
  updatedAt: Date;
  readingTime: string;
  category: string;
  tags: string[];
  seo: { title: string; description: string; keywords: string };
};

/**
 * Turn raw editor / API input into the stored blog fields, applying the defaults
 * for anything left empty. Shared by the admin CMS and the blog integration API.
 * `title` must already be validated as non-empty by the caller.
 */
export function buildBlogFields(
  data: Record<string, unknown>,
  dates: { publishedAt: Date; updatedAt: Date }
): BlogFields {
  const title = String(data.title ?? "").trim();
  const content = String(data.content ?? "").trim();
  const excerpt = String(data.excerpt ?? "").trim() || createExcerpt(content);
  const tags = parseTags(data.tags);

  return {
    title,
    excerpt,
    content,
    featuredImage: String(data.featuredImage ?? "").trim(),
    author: String(data.author ?? "Fillip Technologies").trim() || "Fillip Technologies",
    publishedAt: parseDate(data.publishedAt, dates.publishedAt),
    updatedAt: parseDate(data.updatedAt, dates.updatedAt),
    readingTime: String(data.readingTime ?? "").trim() || readingTime(content),
    category: String(data.category ?? "").trim(),
    tags,
    seo: {
      title: String(data.seoTitle ?? "").trim() || title,
      description: String(data.seoDescription ?? "").trim() || excerpt,
      keywords: String(data.seoKeywords ?? "").trim() || tags.join(", "),
    },
  };
}

export function parseTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((t) => t.trim()).filter(Boolean);
  return String(value ?? "")
    .split(/[\n,]/)
    .map((t) => t.trim())
    .filter(Boolean);
}
