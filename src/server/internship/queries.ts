import "server-only";
import type { QueryFilter, Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { CounterModel, InternshipRegistrationModel, type InternshipRegistrationDoc } from "@/server/db/models";
import type { LeadLocation } from "@/server/contact/geo";
import { REGISTRATION_AMOUNT, REGISTRATION_STATUSES, type RegistrationStatus } from "./constants";
import { fullNameOf, type RegistrationInput } from "./schema";

export type IdCardFile = { url: string; filename: string; type: string };

export type Registration = {
  id: string;
  registrationNo: string;
  name: string;
  firstName: string;
  middleName: string | null;
  lastName: string | null;
  phone: string;
  altPhone: string | null;
  email: string;
  gender: string;
  state: string;
  city: string;
  collegeId: string | null;
  collegeName: string;
  collegeIsCustom: boolean;
  course: string;
  batch: string;
  enrolmentNo: string;
  lastCourse: string;
  percentage: string;
  idCard: IdCardFile | null;
  trackId: string;
  domain: string;
  mode: string;
  termsAcceptedAt: string;
  payment: { transactionId: string; reference: string | null; date: string; amount: number };
  status: RegistrationStatus;
  adminNotes: string | null;
  rejectionReason: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  batchName: string | null;
  location: LeadLocation | null;
  ip: string | null;
  createdAt: string;
  deletedAt: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRegistration(d: any): Registration {
  return {
    id: String(d._id),
    registrationNo: d.registration_no,
    name: d.name,
    firstName: d.first_name ?? d.name,
    middleName: d.middle_name ?? null,
    lastName: d.last_name ?? null,
    phone: d.phone,
    altPhone: d.alt_phone ?? null,
    email: d.email,
    gender: d.gender,
    state: d.state ?? "",
    city: d.city ?? "",
    collegeId: d.college_id ? String(d.college_id) : null,
    collegeName: d.college_name,
    collegeIsCustom: !!d.college_is_custom,
    course: d.course,
    batch: d.batch,
    enrolmentNo: d.enrolment_no ?? "",
    lastCourse: d.last_course ?? "",
    percentage: d.percentage ?? "",
    idCard: d.id_card?.url ? (d.id_card as IdCardFile) : null,
    trackId: d.track_id ?? "",
    domain: d.domain,
    mode: d.mode,
    termsAcceptedAt: new Date(d.terms_accepted_at).toISOString(),
    payment: {
      transactionId: d.payment.transaction_id,
      reference: d.payment.reference ?? null,
      date: d.payment.date,
      amount: d.payment.amount,
    },
    status: d.status,
    adminNotes: d.admin_notes ?? null,
    rejectionReason: d.rejection_reason ?? null,
    verifiedBy: d.verified_by ?? null,
    verifiedAt: d.verified_at ? new Date(d.verified_at).toISOString() : null,
    batchName: d.batch_name ?? null,
    location: (d.location as LeadLocation) ?? null,
    ip: d.ip ?? null,
    createdAt: new Date(d.created_at).toISOString(),
    deletedAt: d.deleted_at ? new Date(d.deleted_at).toISOString() : null,
  };
}

async function nextRegistrationNo(): Promise<string> {
  const counter = await CounterModel.findOneAndUpdate(
    { _id: "internship_registration" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  ).lean();
  return `FT-INT-${String(counter?.seq ?? 1).padStart(4, "0")}`;
}

export class DuplicateRegistrationError extends Error {
  constructor(public field: "transactionId" | "email", message: string) {
    super(message);
  }
}

/**
 * Throws DuplicateRegistrationError if this email already has a live
 * registration for the track, or the transaction ID was already used. Called
 * before a college is resolved (so a rejected request creates no records) and
 * again inside createRegistration to close the race window.
 */
export async function assertNotDuplicate(input: Pick<RegistrationInput, "email" | "transactionId"> & { domain: string }): Promise<void> {
  await dbConnect();
  const email = input.email.toLowerCase();

  // One live registration per email per track (rejected / binned ones don't block a retry).
  const existing = await InternshipRegistrationModel.exists({
    email,
    domain: input.domain,
    status: { $ne: "rejected" },
    deleted_at: null,
  });
  if (existing) {
    throw new DuplicateRegistrationError("email", `This email is already registered for ${input.domain}.`);
  }

  const key = input.transactionId.replace(/\s+/g, "").toUpperCase();
  if (await InternshipRegistrationModel.exists({ "payment.transaction_key": key })) {
    throw new DuplicateRegistrationError("transactionId", "This transaction ID has already been used.");
  }
}

/** Create a registration. Throws DuplicateRegistrationError on a repeat transaction / email+track. */
export async function createRegistration(
  input: RegistrationInput,
  college: { id: Types.ObjectId; name: string; isCustom: boolean },
  extras: { domain: string; idCard: IdCardFile | null; location: LeadLocation | null; ip: string | null }
): Promise<Registration> {
  await assertNotDuplicate({ ...input, domain: extras.domain }); // also checked earlier; this closes the race window
  const email = input.email.toLowerCase();
  const transactionKey = input.transactionId.replace(/\s+/g, "").toUpperCase();

  try {
    const doc = await InternshipRegistrationModel.create({
      registration_no: await nextRegistrationNo(),
      name: fullNameOf(input),
      first_name: input.firstName,
      middle_name: input.middleName || null,
      last_name: input.lastName || null,
      phone: input.phone,
      alt_phone: input.altPhone || null,
      email,
      gender: input.gender,
      state: input.state,
      city: input.city,
      college_id: college.id,
      college_name: college.name,
      college_is_custom: college.isCustom,
      course: input.course,
      batch: input.batch,
      enrolment_no: input.enrolment,
      last_course: input.lastCourse,
      percentage: input.percentage,
      id_card: extras.idCard,
      track_id: input.trackId,
      domain: extras.domain,
      mode: input.mode,
      terms_accepted_at: new Date(),
      payment: {
        transaction_id: input.transactionId,
        transaction_key: transactionKey,
        reference: input.reference || null,
        date: input.date,
        amount: REGISTRATION_AMOUNT,
      },
      location: extras.location,
      ip: extras.ip,
    });
    return toRegistration(doc.toObject());
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      throw new DuplicateRegistrationError("transactionId", "This transaction ID has already been used.");
    }
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* Admin reads                                                         */

export type RegistrationFilters = {
  q?: string;
  status?: RegistrationStatus | "";
  domain?: string;
  mode?: string;
  college?: "custom" | "listed" | "";
  trashed?: boolean;
  page?: number;
  pageSize?: number;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function buildQuery(f: RegistrationFilters): QueryFilter<InternshipRegistrationDoc> {
  const query: QueryFilter<InternshipRegistrationDoc> = f.trashed ? { deleted_at: { $ne: null } } : { deleted_at: null };
  if (f.status && (REGISTRATION_STATUSES as readonly string[]).includes(f.status)) query.status = f.status;
  if (f.domain) query.domain = f.domain;
  if (f.mode) query.mode = f.mode;
  if (f.college === "custom") query.college_is_custom = true;
  if (f.college === "listed") query.college_is_custom = false;
  const q = f.q?.trim();
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    query.$or = [
      { name: re },
      { email: re },
      { phone: re },
      { registration_no: re },
      { "payment.transaction_id": re },
      { college_name: re },
      { enrolment_no: re },
      { city: re },
    ];
  }
  return query;
}

export async function listRegistrations(
  f: RegistrationFilters
): Promise<{ rows: Registration[]; total: number; page: number; pageSize: number }> {
  await dbConnect();
  const pageSize = Math.min(Math.max(f.pageSize ?? 25, 1), 200);
  const page = Math.max(f.page ?? 1, 1);
  const query = buildQuery(f);
  const [docs, total] = await Promise.all([
    InternshipRegistrationModel.find(query)
      .sort({ created_at: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    InternshipRegistrationModel.countDocuments(query),
  ]);
  return { rows: docs.map(toRegistration), total, page, pageSize };
}

/** All rows matching the filters (no paging), capped, for CSV export. */
export async function listRegistrationsForExport(f: RegistrationFilters, cap = 5000): Promise<Registration[]> {
  await dbConnect();
  const docs = await InternshipRegistrationModel.find(buildQuery(f)).sort({ created_at: -1 }).limit(cap).lean();
  return docs.map(toRegistration);
}

export async function countByStatus(): Promise<Record<RegistrationStatus | "trashed", number>> {
  await dbConnect();
  const [grouped, trashed] = await Promise.all([
    InternshipRegistrationModel.aggregate<{ _id: RegistrationStatus; n: number }>([
      { $match: { deleted_at: null } },
      { $group: { _id: "$status", n: { $sum: 1 } } },
    ]),
    InternshipRegistrationModel.countDocuments({ deleted_at: { $ne: null } }),
  ]);
  const out = { pending: 0, verified: 0, rejected: 0, batch_allotted: 0, trashed } as Record<
    RegistrationStatus | "trashed",
    number
  >;
  for (const g of grouped) out[g._id] = g.n;
  return out;
}

export async function getRegistrationById(id: string): Promise<Registration | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await dbConnect();
  const doc = await InternshipRegistrationModel.findById(id).lean();
  return doc ? toRegistration(doc) : null;
}

/* ------------------------------------------------------------------ */
/* Admin writes                                                        */

export async function setRegistrationStatus(
  id: string,
  next: RegistrationStatus,
  opts: { by: string; reason?: string; batchName?: string }
): Promise<Registration | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await dbConnect();
  const set: Record<string, unknown> = { status: next };
  if (next === "verified" || next === "batch_allotted") {
    set.verified_by = opts.by;
    set.verified_at = new Date();
    set.rejection_reason = null;
  }
  if (next === "rejected") {
    set.rejection_reason = opts.reason || null;
    set.verified_by = opts.by;
    set.verified_at = new Date();
  }
  if (next === "pending") {
    set.verified_by = null;
    set.verified_at = null;
  }
  if (next === "batch_allotted") set.batch_name = opts.batchName || null;
  if (next !== "batch_allotted") set.batch_name = null;
  const doc = await InternshipRegistrationModel.findByIdAndUpdate(id, { $set: set }, { returnDocument: "after" }).lean();
  return doc ? toRegistration(doc) : null;
}

export async function setRegistrationNotes(id: string, notes: string): Promise<boolean> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return false;
  await dbConnect();
  const res = await InternshipRegistrationModel.updateOne({ _id: id }, { $set: { admin_notes: notes.trim() || null } });
  return res.matchedCount > 0;
}

export async function trashRegistration(id: string): Promise<boolean> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return false;
  await dbConnect();
  const res = await InternshipRegistrationModel.updateOne({ _id: id, deleted_at: null }, { $set: { deleted_at: new Date() } });
  return res.matchedCount > 0;
}

export async function restoreRegistration(id: string): Promise<boolean> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return false;
  await dbConnect();
  const res = await InternshipRegistrationModel.updateOne({ _id: id }, { $set: { deleted_at: null } });
  return res.matchedCount > 0;
}

export async function deleteRegistrationForever(id: string): Promise<boolean> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return false;
  await dbConnect();
  const res = await InternshipRegistrationModel.deleteOne({ _id: id, deleted_at: { $ne: null } });
  return res.deletedCount > 0;
}
