"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/server/auth/session";
import { UNAUTHORIZED, type SaveState } from "@/server/content/types";
import { dbConnect } from "@/lib/db";
import { CollegeModel, InternshipRegistrationModel } from "@/server/db/models";
import { COLLEGE_NAME_MAX } from "./constants";
import { cleanCollegeName, invalidateCollegeCache, normalizeCollegeName } from "./colleges";
import { searchApprovedForMerge, type AdminCollege } from "./college-admin";

const PATHS = ["/admin/internship/colleges", "/admin/internship"];
const refresh = () => {
  invalidateCollegeCache(); // the registration dropdown sees changes immediately
  PATHS.forEach((p) => revalidatePath(p));
};
const isId = (id: string) => /^[a-f0-9]{24}$/i.test(id);
const fail = (message: string): SaveState => ({ ok: false, message });

export async function approveCollegeAction(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  if (!isId(id)) return fail("College not found.");
  try {
    await dbConnect();
    const res = await CollegeModel.updateOne({ _id: id }, { $set: { status: "approved" } });
    if (!res.matchedCount) return fail("College not found.");
    // Registrations that used this name are no longer a "custom" entry.
    await InternshipRegistrationModel.updateMany({ college_id: id }, { $set: { college_is_custom: false } });
    refresh();
    return { ok: true, message: "Approved." };
  } catch (err) {
    console.error("approveCollegeAction failed:", err);
    return fail("Something went wrong.");
  }
}

/** Rename (fix spelling/casing). Optionally approves in the same step. */
export async function renameCollegeAction(id: string, name: string, approve = false): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  if (!isId(id)) return fail("College not found.");
  const clean = cleanCollegeName(name).slice(0, COLLEGE_NAME_MAX);
  const norm = normalizeCollegeName(clean);
  if (norm.length < 2) return fail("Enter a valid college name.");
  try {
    await dbConnect();
    const clash = await CollegeModel.findOne({ normalized_name: norm, _id: { $ne: id } }).lean();
    if (clash) return fail(`"${clash.name}" already exists. Use Merge instead.`);
    const set: Record<string, unknown> = { name: clean, normalized_name: norm };
    if (approve) set.status = "approved";
    const res = await CollegeModel.updateOne({ _id: id }, { $set: set });
    if (!res.matchedCount) return fail("College not found.");
    await InternshipRegistrationModel.updateMany(
      { college_id: id },
      { $set: { college_name: clean, ...(approve ? { college_is_custom: false } : {}) } }
    );
    refresh();
    return { ok: true, message: approve ? "Renamed and approved." : "Renamed." };
  } catch (err) {
    console.error("renameCollegeAction failed:", err);
    return fail("Something went wrong.");
  }
}

/** Merge `sourceId` into `targetId`: repoint registrations, add usage, delete the source. */
export async function mergeCollegeAction(sourceId: string, targetId: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  if (!isId(sourceId) || !isId(targetId)) return fail("College not found.");
  if (sourceId === targetId) return fail("Pick a different college to merge into.");
  try {
    await dbConnect();
    const [source, target] = await Promise.all([CollegeModel.findById(sourceId).lean(), CollegeModel.findById(targetId).lean()]);
    if (!source || !target) return fail("College not found.");
    await InternshipRegistrationModel.updateMany(
      { college_id: sourceId },
      { $set: { college_id: target._id, college_name: target.name, college_is_custom: target.status === "pending" } }
    );
    await CollegeModel.updateOne({ _id: targetId }, { $inc: { usage_count: source.usage_count ?? 0 } });
    await CollegeModel.deleteOne({ _id: sourceId });
    refresh();
    return { ok: true, message: `Merged into ${target.name}.` };
  } catch (err) {
    console.error("mergeCollegeAction failed:", err);
    return fail("Something went wrong.");
  }
}

/** Remove a pending college. Registrations keep their college_name snapshot. */
export async function rejectCollegeAction(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  if (!isId(id)) return fail("College not found.");
  try {
    await dbConnect();
    const res = await CollegeModel.deleteOne({ _id: id, status: "pending" });
    if (!res.deletedCount) return fail("Only pending colleges can be rejected.");
    await InternshipRegistrationModel.updateMany({ college_id: id }, { $set: { college_id: null, college_is_custom: true } });
    refresh();
    return { ok: true, message: "Removed." };
  } catch (err) {
    console.error("rejectCollegeAction failed:", err);
    return fail("Something went wrong.");
  }
}

/** Take an approved college out of the dropdown (back to pending). */
export async function unlistCollegeAction(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  if (!isId(id)) return fail("College not found.");
  try {
    await dbConnect();
    const res = await CollegeModel.updateOne({ _id: id }, { $set: { status: "pending" } });
    if (!res.matchedCount) return fail("College not found.");
    refresh();
    return { ok: true, message: "Removed from the dropdown." };
  } catch (err) {
    console.error("unlistCollegeAction failed:", err);
    return fail("Something went wrong.");
  }
}

export async function addCollegeAction(name: string, city = "", state = ""): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  const clean = cleanCollegeName(name).slice(0, COLLEGE_NAME_MAX);
  const norm = normalizeCollegeName(clean);
  if (norm.length < 2) return fail("Enter a valid college name.");
  try {
    await dbConnect();
    const existing = await CollegeModel.findOne({ normalized_name: norm }).lean();
    if (existing) {
      if (existing.status === "approved") return fail("This college already exists.");
      await CollegeModel.updateOne({ _id: existing._id }, { $set: { status: "approved" } });
      await InternshipRegistrationModel.updateMany({ college_id: existing._id }, { $set: { college_is_custom: false } });
      refresh();
      return { ok: true, message: "Existing pending college approved." };
    }
    await CollegeModel.create({
      name: clean,
      normalized_name: norm,
      city: city.trim().slice(0, 80) || null,
      state: state.trim().slice(0, 80) || null,
      status: "approved",
      source: "admin",
    });
    refresh();
    return { ok: true, message: "College added." };
  } catch (err) {
    console.error("addCollegeAction failed:", err);
    return fail("Something went wrong.");
  }
}

/** Bulk import: one college per line as `name[,city[,state]]`. Upserts approved colleges. */
export async function importCollegesAction(csv: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 20000);
  if (!lines.length) return fail("Paste at least one line.");
  try {
    await dbConnect();
    const ops = [];
    let skipped = 0;
    for (const line of lines) {
      const [rawName = "", city = "", state = ""] = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const name = cleanCollegeName(rawName).slice(0, COLLEGE_NAME_MAX);
      const norm = normalizeCollegeName(name);
      if (norm.length < 2 || /^(name|college)$/i.test(norm)) {
        skipped++;
        continue;
      }
      ops.push({
        updateOne: {
          filter: { normalized_name: norm },
          update: {
            $set: { status: "approved" as const },
            $setOnInsert: { name, normalized_name: norm, city: city || null, state: state || null, source: "admin" as const, usage_count: 0, created_at: new Date() },
          },
          upsert: true,
        },
      });
    }
    if (!ops.length) return fail("No valid college names found.");
    const res = await CollegeModel.bulkWrite(ops, { ordered: false });
    refresh();
    return { ok: true, message: `Imported: ${res.upsertedCount} new, ${res.modifiedCount} updated${skipped ? `, ${skipped} skipped` : ""}.` };
  } catch (err) {
    console.error("importCollegesAction failed:", err);
    return fail("Something went wrong during import.");
  }
}

export async function searchMergeTargetsAction(q: string): Promise<AdminCollege[]> {
  if (!(await getSession())) return [];
  return searchApprovedForMerge(q.slice(0, 100));
}
