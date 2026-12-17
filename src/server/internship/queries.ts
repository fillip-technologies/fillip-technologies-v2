import "server-only";
import type { QueryFilter, Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { CounterModel, InternshipRegistrationModel, type InternshipRegistrationDoc } from "@/server/db/models";
import type { LeadLocation } from "@/server/contact/geo";
import { REGISTRATION_AMOUNT, REGISTRATION_STATUSES, type RegistrationStatus } from "./constants";
import { fullNameOf, type RegistrationInput } from "./schema";

/** Stored ID card. `url` is null when the file is kept in the database instead of Cloudinary. */
export type IdCardFile = { url: string | null; filename: string; type: string };

export type RegistrationPayment = {
  amount: number; // INR
  currency: string;
  orderId: string | null;
  paymentId: string | null;
  method: string | null;
  paidAt: string | null;
  confirmedVia: string | null;
};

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
  percentage: string;
  idCard: IdCardFile | null;
  trackId: string;
  domain: string;
  mode: string;
  termsAcceptedAt: string;
  payment: RegistrationPayment;
  status: RegistrationStatus;
  certificateId: string | null;
  certificateSentAt: string | null;
  adminNotes: string | null;
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  batchName: string | null;
  location: LeadLocation | null;
  ip: string | null;
  createdAt: string;
  deletedAt: string | null;
};

const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRegistration(d: any): Registration {
  const p = d.payment ?? {};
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
    percentage: d.percentage ?? "",
    // Explicit fields only: never pass the stored file bytes along.
    idCard: d.id_card?.filename
      ? { url: d.id_card.url ?? null, filename: d.id_card.filename, type: d.id_card.type ?? "" }
      : null,
    trackId: d.track_id ?? "",
    domain: d.domain,
    mode: d.mode,
    termsAcceptedAt: new Date(d.terms_accepted_at).toISOString(),
    payment: {
      amount: p.amount ?? REGISTRATION_AMOUNT,
      currency: p.currency ?? "INR",
      orderId: p.razorpay_order_id ?? null,
      paymentId: p.razorpay_payment_id ?? null,
      method: p.method ?? null,
      paidAt: iso(p.paid_at),
      confirmedVia: p.confirmed_via ?? null,
    },
    status: d.status,
    certificateId: d.certificate_id ?? null,
    certificateSentAt: iso(d.certificate_sent_at),
    adminNotes: d.admin_notes ?? null,
    rejectionReason: d.rejection_reason ?? null,
    reviewedBy: d.reviewed_by ?? null,
    reviewedAt: iso(d.reviewed_at),
    batchName: d.batch_name ?? null,
    location: (d.location as LeadLocation) ?? null,
    ip: d.ip ?? null,
    createdAt: new Date(d.created_at).toISOString(),
    deletedAt: iso(d.deleted_at),
  };
}

/** Excluded from every read that builds a Registration. */
const NO_BLOB = { id_card_blob: 0 } as const;

async function nextRegistrationNo(): Promise<string> {
  const counter = await CounterModel.findOneAndUpdate(
    { _id: "internship_registration" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  ).lean();
  return `FT-INT-${String(counter?.seq ?? 1).padStart(4, "0")}`;
}

export class DuplicateRegistrationError extends Error {
  constructor(message: string) {
    super(message);
  }
}

/** Live (not rejected, not binned) registration for this email + track. */
const liveFilter = (email: string, domain: string) => ({
  email: email.toLowerCase(),
  domain,
  status: { $ne: "rejected" as const },
  deleted_at: null,
});

/**
 * Throws DuplicateRegistrationError if this email already has a *paid*
 * registration for the track. An unpaid one doesn't block: it is reused, so a
 * student who abandoned the payment can simply register again.
 */
export async function assertNotDuplicate(input: { email: string; domain: string }): Promise<void> {
  await dbConnect();
  const existing = await InternshipRegistrationModel.findOne(liveFilter(input.email, input.domain), { status: 1 }).lean();
  if (existing && existing.status !== "unpaid") {
    throw new DuplicateRegistrationError(`This email is already registered for ${input.domain}.`);
  }
}

export type RegistrationExtras = {
  domain: string;
  idCard: IdCardFile;
  /** Set when the card couldn't go to Cloudinary. */
  idCardBlob: Buffer | null;
  location: LeadLocation | null;
  ip: string | null;
};

/**
 * Create an unpaid registration, or refresh the student's existing unpaid one
 * for the same track (keeping its registration number). Payment comes later.
 */
export async function upsertUnpaidRegistration(
  input: RegistrationInput,
  college: { id: Types.ObjectId; name: string; isCustom: boolean },
  extras: RegistrationExtras
): Promise<Registration> {
  await assertNotDuplicate({ email: input.email, domain: extras.domain });
  const fields = {
    name: fullNameOf(input),
    first_name: input.firstName,
    middle_name: input.middleName || null,
    last_name: input.lastName || null,
    phone: input.phone,
    alt_phone: input.altPhone || null,
    email: input.email.toLowerCase(),
    gender: input.gender,
    state: input.state,
    city: input.city,
    college_id: college.id,
    college_name: college.name,
    college_is_custom: college.isCustom,
    course: input.course,
    batch: input.batch,
    enrolment_no: input.enrolment,
    percentage: input.percentage,
    id_card: extras.idCard,
    id_card_blob: extras.idCardBlob,
    track_id: input.trackId,
    domain: extras.domain,
    mode: input.mode,
    terms_accepted_at: new Date(),
    location: extras.location,
    ip: extras.ip,
  };

  const refreshed = await InternshipRegistrationModel.findOneAndUpdate(
    { ...liveFilter(input.email, extras.domain), status: "unpaid" },
    { $set: fields },
    { returnDocument: "after", projection: NO_BLOB }
  ).lean();
  if (refreshed) return toRegistration(refreshed);

  const doc = await InternshipRegistrationModel.create({
    ...fields,
    registration_no: await nextRegistrationNo(),
    status: "unpaid",
    payment: { amount: REGISTRATION_AMOUNT, currency: "INR" },
  });
  return toRegistration(doc.toObject());
}

/** Remember the Razorpay order created for this registration. */
export async function setRegistrationOrder(id: string, orderId: string): Promise<void> {
  await dbConnect();
  await InternshipRegistrationModel.updateOne({ _id: id }, { $set: { "payment.razorpay_order_id": orderId } });
}

export async function getRegistrationByOrderId(orderId: string): Promise<Registration | null> {
  await dbConnect();
  const doc = await InternshipRegistrationModel.findOne({ "payment.razorpay_order_id": orderId }, NO_BLOB).lean();
  return doc ? toRegistration(doc) : null;
}

/**
 * Mark the registration owning `orderId` as paid. Idempotent: only the first
 * confirmation (checkout callback, webhook or admin sync) flips it, and only
 * that caller gets `newlyPaid: true` (so emails go out once).
 */
export async function markRegistrationPaid(
  orderId: string,
  payment: { paymentId: string; method: string | null; paidAt: Date; via: "checkout" | "webhook" | "admin-sync" }
): Promise<{ registration: Registration | null; newlyPaid: boolean }> {
  await dbConnect();
  const updated = await InternshipRegistrationModel.findOneAndUpdate(
    { "payment.razorpay_order_id": orderId, "payment.razorpay_payment_id": null },
    {
      $set: {
        status: "paid",
        "payment.razorpay_payment_id": payment.paymentId,
        "payment.method": payment.method,
        "payment.paid_at": payment.paidAt,
        "payment.confirmed_via": payment.via,
      },
    },
    { returnDocument: "after", projection: NO_BLOB }
  ).lean();
  if (updated) return { registration: toRegistration(updated), newlyPaid: true };
  return { registration: await getRegistrationByOrderId(orderId), newlyPaid: false };
}

/** The ID card's bytes when they are stored in the database (Cloudinary fallback). */
export async function getIdCardBlob(id: string): Promise<Buffer | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await dbConnect();
  const doc = await InternshipRegistrationModel.findById(id, { id_card_blob: 1 }).lean();
  const blob = doc?.id_card_blob as unknown;
  if (!blob) return null;
  if (Buffer.isBuffer(blob)) return blob;
  // Lean reads return a BSON Binary.
  const bin = blob as { buffer?: Uint8Array; value?: () => Uint8Array };
  return Buffer.from(bin.buffer ?? bin.value?.() ?? []);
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
      { "payment.razorpay_payment_id": re },
      { "payment.razorpay_order_id": re },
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
    InternshipRegistrationModel.find(query, NO_BLOB)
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
  const docs = await InternshipRegistrationModel.find(buildQuery(f), NO_BLOB).sort({ created_at: -1 }).limit(cap).lean();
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
  const out = { unpaid: 0, paid: 0, rejected: 0, batch_allotted: 0, trashed } as Record<
    RegistrationStatus | "trashed",
    number
  >;
  for (const g of grouped) out[g._id] = g.n;
  return out;
}

export async function getRegistrationById(id: string): Promise<Registration | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await dbConnect();
  const doc = await InternshipRegistrationModel.findById(id, NO_BLOB).lean();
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
  const set: Record<string, unknown> = {
    status: next,
    reviewed_by: opts.by,
    reviewed_at: new Date(),
    rejection_reason: next === "rejected" ? opts.reason || null : null,
    batch_name: next === "batch_allotted" ? opts.batchName || null : null,
  };
  const doc = await InternshipRegistrationModel.findByIdAndUpdate(id, { $set: set }, { returnDocument: "after", projection: NO_BLOB }).lean();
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

/* ------------------------------------------------------------------ */
/* Batch certificate mail                                              */

export type CertificateBatch = { name: string; students: number; withCertificateId: number; sent: number };

/** Batches (batch name given at allotment) with how many students are ready / already mailed. */
export async function listCertificateBatches(): Promise<{ batches: CertificateBatch[]; unnamed: number }> {
  await dbConnect();
  const rows = await InternshipRegistrationModel.aggregate<{ _id: string | null; students: number; withId: number; sent: number }>([
    { $match: { status: "batch_allotted", deleted_at: null } },
    {
      $group: {
        _id: "$batch_name",
        students: { $sum: 1 },
        withId: { $sum: { $cond: [{ $gt: ["$certificate_id", null] }, 1, 0] } },
        sent: { $sum: { $cond: [{ $gt: ["$certificate_sent_at", null] }, 1, 0] } },
      },
    },
  ]);
  const batches = rows
    .filter((r) => r._id)
    .map((r) => ({ name: r._id as string, students: r.students, withCertificateId: r.withId, sent: r.sent }))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  const unnamed = rows.find((r) => !r._id)?.students ?? 0;
  return { batches, unnamed };
}

/** Students of one batch (batch-allotted, not trashed), by name. */
export async function listBatchStudents(batchName: string): Promise<Registration[]> {
  await dbConnect();
  const docs = await InternshipRegistrationModel.find(
    { status: "batch_allotted", deleted_at: null, batch_name: batchName },
    NO_BLOB
  )
    .sort({ name: 1 })
    .lean();
  return docs.map(toRegistration);
}

/**
 * Give every student of a batch who has no certificate ID the next number in
 * sequence: `${prefix}${number padded to digits}`, continuing after the highest
 * number already used with that prefix by anyone. Students are numbered in
 * name order (as listed on the certificate mail page).
 */
export async function assignMissingCertificateIds(
  batchName: string,
  prefix: string,
  digits: number
): Promise<{ id: string; certificateId: string }[]> {
  await dbConnect();
  const missing = await InternshipRegistrationModel.find(
    { status: "batch_allotted", deleted_at: null, batch_name: batchName, certificate_id: null },
    { _id: 1 }
  )
    .sort({ name: 1 })
    .lean();
  if (missing.length === 0) return [];

  const pattern = new RegExp(`^${escapeRegex(prefix)}(\\d+)$`);
  const used = await InternshipRegistrationModel.find(
    { certificate_id: { $regex: `^${escapeRegex(prefix)}\\d+$` } },
    { certificate_id: 1 }
  ).lean();
  let next = used.reduce((max, d) => Math.max(max, Number(pattern.exec(d.certificate_id ?? "")?.[1] ?? 0)), 0) + 1;

  const assigned: { id: string; certificateId: string }[] = [];
  for (const d of missing) {
    // Retry on the rare clash (someone saved the same ID meanwhile).
    for (let attempt = 0; attempt < 20; attempt++) {
      const certificateId = `${prefix}${String(next++).padStart(digits, "0")}`;
      try {
        const res = await InternshipRegistrationModel.updateOne(
          { _id: d._id, certificate_id: null },
          { $set: { certificate_id: certificateId } }
        );
        if (res.modifiedCount) assigned.push({ id: String(d._id), certificateId });
        break;
      } catch (err) {
        if ((err as { code?: number }).code !== 11000) throw err;
      }
    }
  }
  return assigned;
}

export async function markCertificateSent(id: string): Promise<void> {
  await dbConnect();
  await InternshipRegistrationModel.updateOne({ _id: id }, { $set: { certificate_sent_at: new Date() } });
}

/** Thrown when a certificate id is already used by another registration. */
export class DuplicateCertificateIdError extends Error {}

export async function setRegistrationCertificateId(id: string, certificateId: string | null): Promise<boolean> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return false;
  await dbConnect();
  try {
    const res = await InternshipRegistrationModel.updateOne({ _id: id }, { $set: { certificate_id: certificateId } });
    return res.matchedCount > 0;
  } catch (err) {
    if ((err as { code?: number }).code === 11000) throw new DuplicateCertificateIdError("Certificate ID already in use.");
    throw err;
  }
}

export type RegistrationDetailsUpdate = {
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  altPhone: string;
  email: string;
  gender: string;
  state: string;
  city: string;
  percentage: string;
  collegeName: string;
  course: string;
  batch: string;
  enrolmentNo: string;
  trackId: string;
  domain: string;
  mode: string;
};

/** Admin edit of the student, college and programme details. */
export async function updateRegistrationDetails(id: string, v: RegistrationDetailsUpdate): Promise<Registration | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await dbConnect();
  const current = await InternshipRegistrationModel.findById(id, { college_name: 1, college_id: 1, college_is_custom: 1 }).lean();
  if (!current) return null;
  const collegeChanged = current.college_name !== v.collegeName;
  const set: Record<string, unknown> = {
    name: fullNameOf(v),
    first_name: v.firstName,
    middle_name: v.middleName || null,
    last_name: v.lastName || null,
    phone: v.phone,
    alt_phone: v.altPhone || null,
    email: v.email.toLowerCase(),
    gender: v.gender,
    state: v.state,
    city: v.city,
    percentage: v.percentage,
    college_name: v.collegeName,
    course: v.course,
    batch: v.batch,
    enrolment_no: v.enrolmentNo,
    track_id: v.trackId,
    domain: v.domain,
    mode: v.mode,
  };
  // A renamed college no longer points at the matched record.
  if (collegeChanged) {
    set.college_id = null;
    set.college_is_custom = true;
  }
  const doc = await InternshipRegistrationModel.findByIdAndUpdate(id, { $set: set }, { returnDocument: "after", projection: NO_BLOB }).lean();
  return doc ? toRegistration(doc) : null;
}
