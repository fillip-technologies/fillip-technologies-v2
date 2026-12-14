import "server-only";

import { isValidObjectId } from "mongoose";
import { dbConnect } from "@/lib/db";
import { AdPageModel, LeadModel, SiteContentModel } from "@/server/db/models";
import { invalidateSnapshotMany, snapshotRead } from "@/server/content/snapshot-cache";
import { AD_PAGE_SOURCE_PREFIX } from "@/server/contact/lead-sources";
import {
  AD_SERVICES,
  AD_SLUG_MAX,
  AD_SLUG_PATTERN,
  STARTER_AD_PAGES,
  adPagePath,
  getAdService,
  resolveAdPage,
} from "@/data/ad-landing/pages";
import type { AdDesignKey, AdPageEntry, AdPageOverrides, ResolvedAdPage } from "@/data/ad-landing/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Data access for the ad landing pages (collection "ad_pages").
 *
 * Public reads go through the snapshot cache, so a page keeps rendering while
 * the database is unreachable; when nothing is cached either, the built-in
 * starter pages (/lp/<service>/a and /b) still render from code.
 */

/** An ad page as the admin sees it. */
export type AdPageRecord = AdPageEntry & {
  id: string;
  label: string;
  overrides: AdPageOverrides;
  previousSlugs: string[];
  createdAt: string;
  updatedAt: string;
};

const toRecord = (d: any): AdPageRecord => ({
  id: String(d._id),
  service: d.service,
  variant: d.slug,
  design: d.design === "b" ? "b" : "a",
  status: d.status === "paused" ? "paused" : "live",
  label: d.label ?? "",
  overrides: d.overrides && typeof d.overrides === "object" ? (d.overrides as AdPageOverrides) : {},
  previousSlugs: Array.isArray(d.previous_slugs) ? d.previous_slugs.map(String) : [],
  createdAt: new Date(d.created_at ?? Date.now()).toISOString(),
  updatedAt: new Date(d.updated_at ?? Date.now()).toISOString(),
});

/** The public part of a record: what the page needs to render. */
const toEntry = (r: AdPageRecord): AdPageEntry => ({
  id: r.id,
  service: r.service,
  variant: r.variant,
  design: r.design,
  status: r.status,
  label: r.label,
  overrides: r.overrides,
});

/* ---------------------------------------------------------------- seeding -- */

const SEED_MARKER_KEY = "ad-pages:seeded";
const globalForSeed = globalThis as unknown as { _adPagesSeeded?: boolean };

const isDuplicateKey = (err: unknown) =>
  Boolean(err && typeof err === "object" && "code" in err && (err as { code: unknown }).code === 11000);

/**
 * The first time the database is used, copy the starter pages into it so the
 * admin can edit, rename or delete them like any other page. A marker row
 * records that this ran, so deleting every page later doesn't bring the
 * starters back.
 */
async function ensureSeeded(): Promise<void> {
  if (globalForSeed._adPagesSeeded) return;
  await dbConnect();
  if (await SiteContentModel.exists({ key: SEED_MARKER_KEY })) {
    globalForSeed._adPagesSeeded = true;
    return;
  }

  const now = new Date();
  await Promise.all(
    STARTER_AD_PAGES.map((p) =>
      AdPageModel.updateOne(
        { service: p.service, slug: p.variant },
        {
          $setOnInsert: {
            service: p.service,
            slug: p.variant,
            design: p.design,
            status: p.status,
            label: p.label ?? "",
            overrides: {},
            previous_slugs: [],
            created_at: now,
            updated_at: now,
          },
        },
        { upsert: true }
      ).catch((err) => {
        // Two first requests seeding at once: the other one won, which is fine.
        if (!isDuplicateKey(err)) throw err;
      })
    )
  );
  await SiteContentModel.updateOne(
    { key: SEED_MARKER_KEY },
    { $set: { data: { seededAt: now.toISOString() }, updated_at: now } },
    { upsert: true }
  ).catch((err) => {
    if (!isDuplicateKey(err)) throw err;
  });
  globalForSeed._adPagesSeeded = true;
}

/* ----------------------------------------------------------- public reads -- */

type Lookup = { kind: "page"; entry: AdPageEntry } | { kind: "moved"; slug: string } | null;

const pageCacheKey = (service: string, slug: string) => `adpage:${service}/${slug}`;
const LIVE_LIST_KEY = "adpages:live";

function starterLookup(service: string, slug: string): Lookup {
  const entry = STARTER_AD_PAGES.find((p) => p.service === service && p.variant === slug);
  return entry ? { kind: "page", entry } : null;
}

export type AdPageMatch =
  | { kind: "page"; page: ResolvedAdPage }
  /** The page was renamed: `to` is its current path. */
  | { kind: "moved"; to: string };

/** Find the page at /lp/<service>/<slug>, or the page that used to live there. */
export async function findAdPage(service: string, slug: string): Promise<AdPageMatch | null> {
  // Don't query (or cache) URLs that can't be a page.
  if (!getAdService(service) || !AD_SLUG_PATTERN.test(slug) || slug.length > AD_SLUG_MAX) return null;

  const found = await snapshotRead<Lookup>(
    pageCacheKey(service, slug),
    async () => {
      await ensureSeeded();
      const doc = await AdPageModel.findOne({ service, slug }).lean();
      if (doc) return { kind: "page", entry: toEntry(toRecord(doc)) };
      const moved = await AdPageModel.findOne({ service, previous_slugs: slug }, { slug: 1 }).lean();
      return moved ? { kind: "moved", slug: moved.slug } : null;
    },
    starterLookup(service, slug)
  );

  if (!found) return null;
  if (found.kind === "moved") return { kind: "moved", to: adPagePath(service, found.slug) };
  const page = resolveAdPage(found.entry);
  return page ? { kind: "page", page } : null;
}

/** Live pages, for prerendering at build time. */
export async function listLiveAdPages(): Promise<{ service: string; variant: string }[]> {
  return snapshotRead(
    LIVE_LIST_KEY,
    async () => {
      await ensureSeeded();
      const docs = await AdPageModel.find({ status: "live" }, { service: 1, slug: 1 }).lean();
      return docs.map((d) => ({ service: d.service, variant: d.slug }));
    },
    STARTER_AD_PAGES.map((p) => ({ service: p.service, variant: p.variant }))
  );
}

/** Drop cached copies of a page's URLs after a change. */
export async function invalidateAdPageCache(service: string, slugs: string[]): Promise<void> {
  await invalidateSnapshotMany([LIVE_LIST_KEY, ...slugs.map((s) => pageCacheKey(service, s))]);
}

/* ------------------------------------------------------------ admin reads -- */

const serviceOrder = (key: string) => {
  const i = AD_SERVICES.findIndex((s) => s.key === key);
  return i === -1 ? AD_SERVICES.length : i;
};

/** Every page, grouped by service in AD_SERVICES order, oldest first. */
export async function listAdPageRecords(): Promise<AdPageRecord[]> {
  await ensureSeeded();
  const docs = await AdPageModel.find().sort({ created_at: 1 }).lean();
  return docs
    .map(toRecord)
    .sort((a, b) => serviceOrder(a.service) - serviceOrder(b.service));
}

export async function getAdPageRecord(id: string): Promise<AdPageRecord | null> {
  if (!isValidObjectId(id)) return null;
  await dbConnect();
  const doc = await AdPageModel.findById(id).lean();
  return doc ? toRecord(doc) : null;
}

/** The page that owns /lp/<service>/<slug>, now or as an earlier URL. */
export async function findSlugOwner(
  service: string,
  slug: string
): Promise<{ id: string; label: string; current: boolean } | null> {
  await ensureSeeded();
  const doc = await AdPageModel.findOne({
    service,
    $or: [{ slug }, { previous_slugs: slug }],
  }).lean();
  if (!doc) return null;
  return { id: String(doc._id), label: doc.label || doc.slug, current: doc.slug === slug };
}

/** Leads (not in the bin) per page, counting leads from its earlier URLs too. */
export async function countLeadsByAdPage(pages: AdPageRecord[]): Promise<Record<string, number>> {
  await dbConnect();
  const rows = await LeadModel.aggregate<{ _id: string; n: number }>([
    { $match: { source: { $regex: `^${AD_PAGE_SOURCE_PREFIX}` }, deleted_at: null } },
    { $group: { _id: "$source", n: { $sum: 1 } } },
  ]);
  const bySource = new Map(rows.map((r) => [r._id, r.n]));

  const out: Record<string, number> = {};
  for (const p of pages) {
    out[p.id] = [p.variant, ...p.previousSlugs].reduce(
      (sum, slug) => sum + (bySource.get(adLeadSource(p.service, slug)) ?? 0),
      0
    );
  }
  return out;
}

/** The `source` a lead from this page is stored with. */
export function adLeadSource(service: string, slug: string): string {
  return `${AD_PAGE_SOURCE_PREFIX}${service} / ${slug}`.slice(0, 120);
}

/* ----------------------------------------------------------------- writes -- */

export async function insertAdPage(doc: {
  service: string;
  slug: string;
  design: AdDesignKey;
  status: "live" | "paused";
  label: string;
  overrides: AdPageOverrides;
}): Promise<string> {
  await dbConnect();
  const now = new Date();
  const created = await AdPageModel.create({
    ...doc,
    previous_slugs: [],
    created_at: now,
    updated_at: now,
  });
  return String(created._id);
}

export async function updateAdPage(
  id: string,
  patch: Partial<{
    slug: string;
    design: AdDesignKey;
    status: "live" | "paused";
    label: string;
    overrides: AdPageOverrides;
    previous_slugs: string[];
  }>
): Promise<void> {
  await dbConnect();
  await AdPageModel.updateOne({ _id: id }, { $set: { ...patch, updated_at: new Date() } });
}

export async function deleteAdPageRow(id: string): Promise<void> {
  await dbConnect();
  await AdPageModel.deleteOne({ _id: id });
}
