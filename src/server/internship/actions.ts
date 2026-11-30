"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/server/auth/session";
import { UNAUTHORIZED, type SaveState } from "@/server/content/types";
import { REGISTRATION_STATUSES, STATUS_TRANSITIONS, type RegistrationStatus } from "./constants";
import {
  deleteRegistrationForever,
  getRegistrationById,
  restoreRegistration,
  setRegistrationNotes,
  setRegistrationStatus,
  trashRegistration,
} from "./queries";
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
