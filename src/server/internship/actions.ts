"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/server/auth/session";
import { UNAUTHORIZED, type SaveState } from "@/server/content/types";
import { REGISTRATION_STATUSES, STATUS_TRANSITIONS, type RegistrationStatus } from "./constants";
import {
  DuplicateCertificateIdError,
  deleteRegistrationForever,
  setRegistrationCertificateId,
  updateRegistrationDetails,
  getRegistrationById,
  restoreRegistration,
  setRegistrationNotes,
  setRegistrationStatus,
  trashRegistration,
} from "./queries";
import { TRACKS } from "@/components/internship/constants";
import { adminEditSchema } from "./schema";
import {
  BODY_PLACEHOLDERS,
  CERTIFICATE_TEXT_LIMITS,
  HEX_COLOR,
  SIGNATURE_DATA_URL,
  SIGNATURE_MAX_BYTES,
  type CertificateSettings,
} from "./certificate-config";
import { saveCertificateSettingsRow } from "./certificate-settings";
import { sendBatchAllotted, sendRegistrationRejected } from "./mail";
import { syncOrderPayment } from "./payment";

const PATH = "/admin/internship";

/**
 * Admin action: move a registration along paid -> batch_allotted, reject it,
 * or undo a rejection. "Paid" itself only ever comes from Razorpay. Emails the
 * student (best-effort).
 */
export async function updateRegistrationStatusAction(
  id: string,
  next: string,
  opts: { reason?: string; batchName?: string } = {}
): Promise<SaveState> {
  const session = await getSession();
  if (!session) return UNAUTHORIZED;
  if (!(REGISTRATION_STATUSES as readonly string[]).includes(next)) return { ok: false, message: "Unknown status." };
  let target = next as RegistrationStatus;

  try {
    const current = await getRegistrationById(id);
    if (!current) return { ok: false, message: "Registration not found." };

    // Undo reject: back to wherever the payment says it belongs.
    const undoingReject = current.status === "rejected";
    if (undoingReject) {
      target = current.payment.paymentId ? "paid" : "unpaid";
    } else if (current.status === target) {
      // Re-allotting just changes the batch name; anything else is a no-op.
      if (target !== "batch_allotted") return { ok: true, message: "No change." };
    } else if (!STATUS_TRANSITIONS[current.status].includes(target)) {
      return { ok: false, message: `Can't move from ${current.status} to ${target}.` };
    }

    const reason = opts.reason?.trim().slice(0, 500);
    const batchName = opts.batchName?.trim().slice(0, 100);
    if (target === "rejected" && !reason) return { ok: false, message: "Give a reason for rejecting." };
    if (target === "batch_allotted" && !batchName) return { ok: false, message: "Enter the batch name." };

    const updated = await setRegistrationStatus(id, target, { by: session.email, reason, batchName });
    if (!updated) return { ok: false, message: "Registration not found." };
    revalidatePath(PATH);

    // Student emails are best-effort; the status change is already saved.
    try {
      if (target === "rejected") await sendRegistrationRejected(updated);
      else if (target === "batch_allotted") await sendBatchAllotted(updated);
    } catch (mailErr) {
      console.error("Internship status email failed:", mailErr);
    }
    return { ok: true, message: undoingReject ? "Rejection undone." : "Status updated." };
  } catch (err) {
    console.error("updateRegistrationStatusAction failed:", err);
    return { ok: false, message: "Something went wrong while updating." };
  }
}

/** Admin action: ask Razorpay whether an unpaid registration's order has been paid. */
export async function syncRegistrationPaymentAction(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  try {
    const reg = await getRegistrationById(id);
    if (!reg) return { ok: false, message: "Registration not found." };
    if (reg.payment.paymentId) return { ok: true, message: "Already paid." };
    if (!reg.payment.orderId) return { ok: false, message: "No Razorpay order for this registration yet." };
    const result = await syncOrderPayment(reg.payment.orderId);
    revalidatePath(PATH);
    return result.ok ? { ok: true, message: "Payment found and confirmed." } : { ok: false, message: result.reason };
  } catch (err) {
    console.error("syncRegistrationPaymentAction failed:", err);
    return { ok: false, message: "Couldn't reach Razorpay. Try again." };
  }
}

export async function saveRegistrationNotesAction(id: string, notes: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  try {
    const ok = await setRegistrationNotes(id, notes.slice(0, 2000));
    if (!ok) return { ok: false, message: "Registration not found." };
    revalidatePath(PATH);
    return { ok: true, message: "Notes saved." };
  } catch (err) {
    console.error("saveRegistrationNotesAction failed:", err);
    return { ok: false, message: "Something went wrong while saving." };
  }
}

export async function trashRegistrationAction(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  try {
    if (!(await trashRegistration(id))) return { ok: false, message: "Registration not found." };
    revalidatePath(PATH);
    return { ok: true, message: "Moved to Bin." };
  } catch (err) {
    console.error("trashRegistrationAction failed:", err);
    return { ok: false, message: "Something went wrong." };
  }
}

export async function restoreRegistrationAction(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  try {
    if (!(await restoreRegistration(id))) return { ok: false, message: "Registration not found." };
    revalidatePath(PATH);
    return { ok: true, message: "Restored." };
  } catch (err) {
    console.error("restoreRegistrationAction failed:", err);
    return { ok: false, message: "Something went wrong." };
  }
}

export async function deleteRegistrationForeverAction(id: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  try {
    if (!(await deleteRegistrationForever(id))) return { ok: false, message: "Only binned registrations can be deleted." };
    revalidatePath(PATH);
    return { ok: true, message: "Deleted permanently." };
  } catch (err) {
    console.error("deleteRegistrationForeverAction failed:", err);
    return { ok: false, message: "Something went wrong." };
  }
}

const CERT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/.]{1,39}$/;

/** Admin action: save (or clear, with an empty string) the certificate id printed on the certificate. */
export async function saveCertificateIdAction(id: string, certificateId: string): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  const value = certificateId.trim();
  if (value && !CERT_ID_RE.test(value)) {
    return { ok: false, message: "Use 2–40 letters, numbers, - _ / . (no spaces)." };
  }
  try {
    if (!(await setRegistrationCertificateId(id, value || null))) return { ok: false, message: "Registration not found." };
    revalidatePath(PATH);
    return { ok: true, message: value ? "Certificate ID saved." : "Certificate ID cleared." };
  } catch (err) {
    if (err instanceof DuplicateCertificateIdError) return { ok: false, message: "That certificate ID is already used by another student." };
    console.error("saveCertificateIdAction failed:", err);
    return { ok: false, message: "Something went wrong while saving." };
  }
}

/** Admin action: edit a registration's student, college and programme details. */
export async function updateRegistrationDetailsAction(id: string, raw: unknown): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  const parsed = adminEditSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the details." };
  const v = parsed.data;
  const track = TRACKS.find((t) => t.id === v.trackId);
  if (!track) return { ok: false, message: "Choose a track." };
  try {
    const updated = await updateRegistrationDetails(id, { ...v, domain: track.title });
    if (!updated) return { ok: false, message: "Registration not found." };
    revalidatePath(PATH);
    return { ok: true, message: "Details updated." };
  } catch (err) {
    console.error("updateRegistrationDetailsAction failed:", err);
    return { ok: false, message: "Something went wrong while saving." };
  }
}

/** Admin action: save the certificate layout/text settings. */
export async function saveCertificateSettingsAction(input: CertificateSettings): Promise<SaveState> {
  if (!(await getSession())) return UNAUTHORIZED;
  const s: CertificateSettings = {
    ...input,
    title: String(input.title ?? "").trim(),
    preface: String(input.preface ?? "").trim(),
    body: String(input.body ?? "").trim(),
    leftLabel: String(input.leftLabel ?? "").trim(),
    rightLabel: String(input.rightLabel ?? "").trim(),
    idLabel: String(input.idLabel ?? "").trim(),
    accentColor: String(input.accentColor ?? ""),
    leftSignature: String(input.leftSignature ?? ""),
    rightSignature: String(input.rightSignature ?? ""),
    showMedal: input.showMedal === true,
    underline: (Array.isArray(input.underline) ? input.underline : []).filter((k) => BODY_PLACEHOLDERS.some((p) => p.key === k)),
    tracks: {},
  };
  const validIds = new Set(TRACKS.map((t) => t.id));
  for (const [id, o] of Object.entries(input.tracks ?? {})) {
    if (!validIds.has(id)) continue;
    s.tracks[id] = {
      leftLabel: String(o?.leftLabel ?? "").trim(),
      rightLabel: String(o?.rightLabel ?? "").trim(),
      leftSignature: String(o?.leftSignature ?? ""),
      rightSignature: String(o?.rightSignature ?? ""),
    };
    if (s.tracks[id].leftLabel.length > CERTIFICATE_TEXT_LIMITS.leftLabel || s.tracks[id].rightLabel.length > CERTIFICATE_TEXT_LIMITS.rightLabel) {
      return { ok: false, message: "A track's line label is too long." };
    }
  }
  for (const [key, max] of Object.entries(CERTIFICATE_TEXT_LIMITS)) {
    if (s[key as keyof typeof CERTIFICATE_TEXT_LIMITS].length > max) return { ok: false, message: `${key} is too long (max ${max}).` };
  }
  if (!s.title) return { ok: false, message: "Enter the certificate title." };
  if (!s.body) return { ok: false, message: "Enter the certificate text." };
  if (!HEX_COLOR.test(s.accentColor)) return { ok: false, message: "Pick a valid accent colour." };
  const sigs = [s.leftSignature, s.rightSignature, ...Object.values(s.tracks).flatMap((o) => [o.leftSignature, o.rightSignature])];
  for (const sig of sigs) {
    if (sig && (!SIGNATURE_DATA_URL.test(sig) || sig.length > SIGNATURE_MAX_BYTES * 1.4)) {
      return { ok: false, message: "Signature must be a PNG or JPG under 400 KB." };
    }
  }
  try {
    await saveCertificateSettingsRow(s);
    revalidatePath("/admin/internship/certificate-setup");
    return { ok: true, message: "Certificate setup saved." };
  } catch (err) {
    console.error("saveCertificateSettingsAction failed:", err);
    return { ok: false, message: "Something went wrong while saving." };
  }
}
