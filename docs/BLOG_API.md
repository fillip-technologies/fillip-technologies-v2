# Blog API — Create, Update, Publish, Delete

Reference for building an MCP AI agent that manages blog posts on the Fillip Technologies site.

> **Status:** The REST API in section 2 is implemented. It works on a server once
> `BLOG_API_KEY` is set there and this code is deployed. Section 1 describes the admin CMS internals.

**MCP client configuration**

```
CMS_MODE=live
FILLIP_CMS_BASE_URL=https://www.filliptechnologies.com/api/integrations/blogs
FILLIP_CMS_API_KEY=<shared securely, never committed>
```

Use the `www.` host exactly: the bare domain redirects, which can break writes.

---

## 1. Current implementation (server actions)

Source: `src/server/content/blog-actions.ts`
Auth: `admin_session` cookie (JWT, HS256, 7 days), set by `POST /api/auth/login`.

### Common response

```json
{ "ok": true, "message": "Saved. Blog content has been refreshed." }
```

Not logged in:

```json
{ "ok": false, "message": "Not authorized." }
```

### 1.1 Create — `createBlogPost(title, slug?)`

Creates an **empty draft** (`published: false`).

Input:

```json
{
  "title": "How to Choose a Web Development Partner",
  "slug": "choose-web-development-partner"
}
```

- `title` — required.
- `slug` — optional; if omitted it is generated from the title (lowercase letters, numbers, dashes).
- Fails if the slug already exists.

Output:

```json
{
  "ok": true,
  "message": "Draft created. Add content, then publish when ready.",
  "slug": "choose-web-development-partner"
}
```

Errors:

```json
{ "ok": false, "message": "Enter a title for the blog post." }
{ "ok": false, "message": "A blog with slug \"choose-web-development-partner\" already exists." }
```

### 1.2 Update — `saveBlogPost(slug, data)`

Overwrites **all** editable fields of the post. The slug itself cannot be changed.

`data`:

```json
{
  "title": "How to Choose a Web Development Partner",
  "content": "<h2>Introduction</h2><p>Choosing a partner...</p><h3>Budget</h3><p>...</p>",
  "excerpt": "",
  "featuredImage": "https://res.cloudinary.com/<cloud>/image/upload/v123/cover.webp",
  "author": "Fillip Technologies",
  "publishedAt": "2026-12-15T00:00:00Z",
  "updatedAt": "2026-12-15T00:00:00Z",
  "readingTime": "",
  "category": "Web Development",
  "tags": ["nextjs", "seo", "web development"],
  "seoTitle": "",
  "seoDescription": "",
  "seoKeywords": ""
}
```

| Field | Type | Required | Notes / default when empty |
|---|---|---|---|
| `title` | string | yes | — |
| `content` | string (**HTML**) | no | Rendered as raw HTML. `<h2>`/`<h3>` build the table of contents. Not Markdown. |
| `excerpt` | string | no | First ~170 chars of the content's plain text |
| `featuredImage` | string (URL) | no | `""` |
| `author` | string | no | `"Fillip Technologies"` |
| `publishedAt` | ISO date string | no | Keeps the current value if empty/invalid |
| `updatedAt` | ISO date string | no | Keeps the current value if empty/invalid |
| `readingTime` | string, e.g. `"5 min"` | no | Calculated at 200 words/min |
| `category` | string | no | `""` |
| `tags` | string[] **or** comma/newline-separated string | no | `[]` |
| `seoTitle` | string | no | `title` |
| `seoDescription` | string | no | `excerpt` |
| `seoKeywords` | string | no | `tags` joined with `", "` |

Output:

```json
{ "ok": true, "message": "Saved. Blog content has been refreshed." }
```

Errors:

```json
{ "ok": false, "message": "Unknown blog post." }
{ "ok": false, "message": "Title is required." }
```

### 1.3 Publish / unpublish — `setBlogPostPublished(slug, published)`

```json
{ "slug": "choose-web-development-partner", "published": true }
```

Output:

```json
{ "ok": true, "message": "Published. The blog post is live." }
{ "ok": true, "message": "Unpublished. The blog post is hidden." }
```

### 1.4 Delete — `deleteBlogPost(slug)`

**Permanent** — there is no trash/undo.

```json
{ "slug": "choose-web-development-partner" }
```

Output:

```json
{ "ok": true, "message": "Blog post deleted." }
```

### 1.5 Image upload — `POST /api/admin/upload` (real HTTP route)

- Auth: `admin_session` cookie.
- Body: `multipart/form-data` with a `file` field.
- Allowed: png, jpg, webp, gif, svg, avif — max **5 MB**.
- Uploads to Cloudinary and returns the hosted URL. Use it as `featuredImage` or inside `content` `<img src>`.

### 1.6 Stored document (MongoDB, collection `blogs`)

Source: `src/server/db/models/blog-post.ts`

```json
{
  "id": 42,
  "title": "How to Choose a Web Development Partner",
  "slug": "choose-web-development-partner",
  "excerpt": "Choosing a partner...",
  "content": "<h2>Introduction</h2><p>...</p>",
  "featured_image": "https://res.cloudinary.com/...",
  "author": "Fillip Technologies",
  "published_at": "2026-12-15T00:00:00.000Z",
  "updated_at": "2026-12-15T00:00:00.000Z",
  "reading_time": "5 min",
  "category": "Web Development",
  "tags": ["nextjs", "seo"],
  "seo": {
    "title": "How to Choose a Web Development Partner",
    "description": "Choosing a partner...",
    "keywords": "nextjs, seo"
  },
  "published": false,
  "sort_order": 12,
  "created_at": "2026-12-15T00:00:00.000Z",
  "updated_db_at": "2026-12-15T00:00:00.000Z"
}
```

Every write refreshes the cache and revalidates `/`, `/blog`, `/blog/<slug>` and `/sitemap.xml`, so changes go live right away.

---

## 2. REST API for the MCP agent

It follows the existing `/api/integrations/leads` pattern: a separate API key, rate limiting,
and no admin cookie needed.

**Base path:** `/api/integrations/blogs`
**Auth header:** `Authorization: Bearer <BLOG_API_KEY>` (or `x-api-key: <BLOG_API_KEY>`)
**Content-Type:** `application/json`

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/integrations/blogs` | List all posts (drafts included) |
| `GET` | `/api/integrations/blogs/:slug` | Get one post |
| `POST` | `/api/integrations/blogs` | Create a post |
| `PATCH` | `/api/integrations/blogs/:slug` | Partial update (only the fields sent) |
| `POST` | `/api/integrations/blogs/:slug/publish` | Publish / unpublish |
| `DELETE` | `/api/integrations/blogs/:slug` | Delete permanently |
| `POST` | `/api/integrations/blogs/upload` | Upload an image |

- Rate limit: 60 requests per minute per IP.
- Unknown fields are rejected (422).
- `content` is sanitised: scripts, iframes, inline styles, classes and event handlers are removed.
- `featuredImage` must be an `https://` URL or a site path starting with `/`.
- New posts default to category `"Blog"`. The slug `upload` is reserved.
- `PATCH` sets `updatedAt` to now unless you send it. Auto-generated excerpt, reading time and SEO
  fields are regenerated; hand-written ones are kept.

**Image upload:** `multipart/form-data` with a `file` field; png, jpg, webp, gif or avif (no SVG),
max 5 MB. Response `201`: `{ "ok": true, "url": "https://res.cloudinary.com/..." }`

### 2.1 Create — `POST /api/integrations/blogs`

Request:

```json
{
  "title": "How to Choose a Web Development Partner",
  "slug": "choose-web-development-partner",
  "content": "<h2>Introduction</h2><p>...</p>",
  "excerpt": "",
  "featuredImage": "",
  "author": "Fillip Technologies",
  "category": "Web Development",
  "tags": ["nextjs", "seo"],
  "seoTitle": "",
  "seoDescription": "",
  "seoKeywords": "",
  "published": false
}
```

Only `title` is required. The same defaults as section 1.2 apply.

Response `201`:

```json
{
  "ok": true,
  "post": {
    "slug": "choose-web-development-partner",
    "title": "How to Choose a Web Development Partner",
    "excerpt": "...",
    "content": "<h2>Introduction</h2><p>...</p>",
    "featuredImage": "",
    "author": "Fillip Technologies",
    "publishedAt": "2026-12-15T00:00:00.000Z",
    "updatedAt": "2026-12-15T00:00:00.000Z",
    "readingTime": "5 min",
    "category": "Web Development",
    "tags": ["nextjs", "seo"],
    "seo": { "title": "...", "description": "...", "keywords": "nextjs, seo" },
    "published": false,
    "url": "https://www.filliptechnologies.com/blog/choose-web-development-partner"
  }
}
```

### 2.2 Update — `PATCH /api/integrations/blogs/:slug`

Send only the fields to change:

```json
{
  "content": "<h2>Updated intro</h2><p>...</p>",
  "tags": ["nextjs", "seo", "hiring"]
}
```

Response `200`: `{ "ok": true, "post": { ...full post... } }`

### 2.3 Publish — `POST /api/integrations/blogs/:slug/publish`

```json
{ "published": true }
```

Response `200`: `{ "ok": true, "post": { ..., "published": true } }`

### 2.4 Delete — `DELETE /api/integrations/blogs/:slug`

Response `200`: `{ "ok": true, "slug": "choose-web-development-partner" }`

### 2.5 List — `GET /api/integrations/blogs?page=1&limit=50&published=true` (max `limit` 200)

```json
{
  "ok": true,
  "count": 2,
  "total": 2,
  "page": 1,
  "limit": 50,
  "has_more": false,
  "posts": [
    { "slug": "...", "title": "...", "excerpt": "...", "category": "...", "published": true, "publishedAt": "...", "updatedAt": "..." }
  ]
}
```

### 2.6 Errors

```json
{ "error": "Title is required." }
```

| Status | Meaning |
|---|---|
| 400 | Invalid JSON / invalid query |
| 401 | Missing or wrong API key |
| 404 | Unknown slug |
| 409 | Slug already exists (create) |
| 413 | Image too large |
| 415 | Unsupported image type |
| 422 | Validation failed (e.g. empty title, unknown field) |
| 429 | Rate limited (`Retry-After` header) |
| 503 | `BLOG_API_KEY` or image hosting not configured on the server |

---

## 3. Suggested MCP tools

| Tool | Calls |
|---|---|
| `list_blogs(page?, limit?, published?)` | `GET /api/integrations/blogs` |
| `get_blog(slug)` | `GET /api/integrations/blogs/:slug` |
| `create_blog(title, content?, slug?, category?, tags?, seo..., published?)` | `POST /api/integrations/blogs` |
| `update_blog(slug, fields)` | `PATCH /api/integrations/blogs/:slug` |
| `publish_blog(slug, published)` | `POST /api/integrations/blogs/:slug/publish` |
| `delete_blog(slug)` | `DELETE /api/integrations/blogs/:slug` (ask the user to confirm first) |

Notes for the agent:

- Write `content` as **HTML** (`<h2>`, `<h3>`, `<p>`, `<ul>`, `<ol>`, `<blockquote>`, `<table>`, `<img>`, `<a>`), not Markdown.
- Create posts as drafts (`published: false`) and publish them only after review.
- Deleting a post is permanent.
