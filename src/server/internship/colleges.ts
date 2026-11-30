import "server-only";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { CollegeModel } from "@/server/db/models";
import { rankColleges, type FuzzyCandidate } from "./college-fuzzy";

/** Lowercase, strip punctuation, collapse spaces: the dedupe key for a college name. */
export function normalizeCollegeName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Collapse whitespace and cap length for a name we will store/display. */
export function cleanCollegeName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

export type CollegeOption = { id: string; name: string; city: string | null; state: string | null };

/* ------------------------------------------------------------------ */
/* Fuzzy typeahead                                                     */

type CachedCollege = FuzzyCandidate & CollegeOption;

// Approved colleges, held in memory for fuzzy ranking. Refreshed every minute
// and cleared by admin college actions (invalidateCollegeCache).
const CACHE_TTL_MS = 60 * 1000;
const globalForColleges = globalThis as unknown as {
  approvedColleges?: { at: number; rows: Promise<CachedCollege[]> };
};

export function invalidateCollegeCache(): void {
  globalForColleges.approvedColleges = undefined;
}

async function approvedColleges(): Promise<CachedCollege[]> {
  const cached = globalForColleges.approvedColleges;
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.rows;
  const rows = (async () => {
    await dbConnect();
    const docs = await CollegeModel.find({ status: "approved" }, { name: 1, normalized_name: 1, city: 1, state: 1, usage_count: 1 }).lean();
    return docs.map((d) => ({
      id: String(d._id),
      name: d.name,
      normalized: d.normalized_name,
      city: d.city ?? null,
      state: d.state ?? null,
      usageCount: d.usage_count ?? 0,
    }));
  })();
  globalForColleges.approvedColleges = { at: Date.now(), rows };
  rows.catch(() => invalidateCollegeCache()); // don't cache a failed load
  return rows;
}

/**
 * Typeahead: approved colleges ranked by fuzzy match, so typos ("collage"),
 * initials ("AN college" -> "A.N. College"), acronyms ("nit patna") and
 * abbreviations ("patna univ") all find the right college.
 */
export async function searchColleges(q: string, limit = 10): Promise<CollegeOption[]> {
  const norm = normalizeCollegeName(q);
  if (norm.length < 2) return [];
  const ranked = rankColleges(norm, await approvedColleges(), limit);
  return ranked.map(({ id, name, city, state }) => ({ id, name, city, state }));
}

export type ResolvedCollege = { id: Types.ObjectId; name: string; isCustom: boolean };

/**
 * Turn the submitted college (an id, or free text) into a College record.
 * - id given and found  -> that college (name taken from the DB, not the client)
 * - text matching one   -> that college
 * - otherwise           -> a new `pending` college (custom entry)
 */
export async function resolveCollege(input: { collegeId?: string | null; college: string }): Promise<ResolvedCollege> {
  await dbConnect();

  if (input.collegeId) {
    const doc = await CollegeModel.findById(input.collegeId).lean();
    if (doc) return { id: doc._id as Types.ObjectId, name: doc.name, isCustom: doc.status === "pending" };
    // Unknown id: fall through to treat the typed text as a custom entry.
  }

  const name = cleanCollegeName(input.college);
  const norm = normalizeCollegeName(name);
  if (!norm) throw new Error("College name is required.");

  const existing = await CollegeModel.findOne({ normalized_name: norm }).lean();
  if (existing) {
    return { id: existing._id as Types.ObjectId, name: existing.name, isCustom: existing.status === "pending" };
  }

  try {
    const created = await CollegeModel.create({ name, normalized_name: norm, status: "pending", source: "user" });
    return { id: created._id as Types.ObjectId, name: created.name, isCustom: true };
  } catch (err) {
    // Lost a race with a concurrent identical submission: reuse that record.
    if ((err as { code?: number }).code === 11000) {
      const again = await CollegeModel.findOne({ normalized_name: norm }).lean();
      if (again) return { id: again._id as Types.ObjectId, name: again.name, isCustom: again.status === "pending" };
    }
    throw err;
  }
}
