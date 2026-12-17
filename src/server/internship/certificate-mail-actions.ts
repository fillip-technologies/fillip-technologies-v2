"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/server/auth/session";
import { settingsForTrack } from "./certificate-config";
import { getCertificateSettings } from "./certificate-settings";
import { generateCertificatePdf } from "./certificate";
import { sendCertificateEmail } from "./mail";
import { assignMissingCertificateIds, getRegistrationById, markCertificateSent } from "./queries";

export type CertificateMailResult = { ok: boolean; message: string; sentAt?: string };

const NOTE_MAX = 2000;

/**
 * Email one student their certificate PDF. The batch page calls this once per
 * student, so a large batch never hits a request time limit and the admin sees
 * progress and per-student failures.
 */
export async function sendCertificateMailAction(id: string, note: string): Promise<CertificateMailResult> {
  if (!(await getSession())) return { ok: false, message: "Your session has expired. Please sign in again." };

  const reg = await getRegistrationById(String(id));
  if (!reg || reg.deletedAt) return { ok: false, message: "Registration not found." };
  if (reg.status !== "batch_allotted") return { ok: false, message: "Student is not in an allotted batch." };
  if (!reg.certificateId) return { ok: false, message: "No certificate ID yet." };

  const text = String(note ?? "").trim().slice(0, NOTE_MAX);
  try {
    const settings = await getCertificateSettings();
    const pdf = await generateCertificatePdf(
      { name: reg.name, programme: reg.domain, certificateId: reg.certificateId },
      settingsForTrack(settings, reg.trackId)
    );
    await sendCertificateEmail(reg, pdf, text);
  } catch (err) {
    console.error(`Certificate mail failed for ${reg.registrationNo}:`, err);
    return { ok: false, message: err instanceof Error ? err.message : "Sending failed." };
  }

  await markCertificateSent(reg.id);
  revalidatePath("/admin/internship/certificate-mail");
  return { ok: true, message: "Sent", sentAt: new Date().toISOString() };
}

/** Certificate ID prefix: letters, numbers and - _ / . (the number is appended). Mirrors CERT_ID_RE in actions.ts. */
const PREFIX_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/.]{0,29}$/;

export type AutoAssignResult = { ok: boolean; message: string; assigned?: { id: string; certificateId: string }[] };

/** Fill in the next certificate IDs for every student of a batch who has none. */
export async function autoAssignCertificateIdsAction(batchName: string, prefix: string, digits: number): Promise<AutoAssignResult> {
  if (!(await getSession())) return { ok: false, message: "Your session has expired. Please sign in again." };
  const p = String(prefix ?? "").trim();
  const d = Math.trunc(Number(digits));
  if (!PREFIX_RE.test(p)) return { ok: false, message: "Prefix: use letters, numbers, - _ / . (no spaces), up to 30 characters." };
  if (!(d >= 1 && d <= 8)) return { ok: false, message: "Digits must be between 1 and 8." };
  if (!batchName) return { ok: false, message: "Choose a batch first." };

  try {
    const assigned = await assignMissingCertificateIds(String(batchName), p, d);
    revalidatePath("/admin/internship/certificate-mail");
    revalidatePath("/admin/internship");
    return {
      ok: true,
      message: assigned.length
        ? `Assigned ${assigned.length} certificate ID${assigned.length === 1 ? "" : "s"} (${assigned[0].certificateId}${assigned.length > 1 ? ` to ${assigned[assigned.length - 1].certificateId}` : ""}).`
        : "Everyone in this batch already has a certificate ID.",
      assigned,
    };
  } catch (err) {
    console.error("autoAssignCertificateIdsAction failed:", err);
    return { ok: false, message: "Couldn't assign the IDs. Please try again." };
  }
}
