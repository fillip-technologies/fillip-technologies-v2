import "server-only";
import { dbConnect } from "@/lib/db";
import { CollegeModel } from "@/server/db/models";
import { searchColleges } from "./colleges";

export type AdminCollege = {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
  status: "approved" | "pending";
  source: "seed" | "admin" | "user";
  usageCount: number;
  createdAt: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toAdminCollege = (d: any): AdminCollege => ({
  id: String(d._id),
  name: d.name,
  city: d.city ?? null,
  state: d.state ?? null,
  status: d.status,
  source: d.source,
  usageCount: d.usage_count ?? 0,
  createdAt: new Date(d.created_at).toISOString(),
});

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listCollegesAdmin(opts: {
  status: "approved" | "pending";
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ rows: AdminCollege[]; total: number; page: number; pageSize: number }> {
  await dbConnect();
  const pageSize = Math.min(Math.max(opts.pageSize ?? 50, 1), 200);
  const page = Math.max(opts.page ?? 1, 1);
  const query: Record<string, unknown> = { status: opts.status };
  if (opts.q?.trim()) query.name = new RegExp(escapeRegex(opts.q.trim()), "i");
  const [docs, total] = await Promise.all([
    CollegeModel.find(query)
      .sort(opts.status === "pending" ? { created_at: -1 } : { normalized_name: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    CollegeModel.countDocuments(query),
  ]);
  return { rows: docs.map(toAdminCollege), total, page, pageSize };
}

export async function countColleges(): Promise<{ approved: number; pending: number }> {
  await dbConnect();
  const [approved, pending] = await Promise.all([
    CollegeModel.countDocuments({ status: "approved" }),
    CollegeModel.countDocuments({ status: "pending" }),
  ]);
  return { approved, pending };
}

/** Approved colleges for the "merge into" picker (name search, small page). */
export async function searchApprovedForMerge(q: string): Promise<AdminCollege[]> {
  await dbConnect();
  if (q.trim().length >= 2) {
    // Same fuzzy ranking as the registration dropdown, so near-duplicates show up.
    const ranked = await searchColleges(q, 8);
    if (!ranked.length) return [];
    const docs = await CollegeModel.find({ _id: { $in: ranked.map((r) => r.id) } }).lean();
    const byId = new Map(docs.map((d) => [String(d._id), d]));
    return ranked.flatMap((r) => (byId.has(r.id) ? [toAdminCollege(byId.get(r.id))] : []));
  }
  const docs = await CollegeModel.find({ status: "approved" }).sort({ usage_count: -1, normalized_name: 1 }).limit(8).lean();
  return docs.map(toAdminCollege);
}
