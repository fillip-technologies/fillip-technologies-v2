import "server-only";
import { COMPANY } from "@/data/pricing";
import { ENGINEERS_CLINIC } from "@/components/internship/constants";
import type { Registration } from "./queries";
import { getMailer, SMTP_NOT_CONFIGURED } from "@/server/mail/transport";

/**
 * Internship emails (team notification + student confirmations). All sends are
 * best-effort and no-op when SMTP isn't configured; callers must not let a
 * mail failure fail the request.
 *
 * They go out from the Internship mail account (Admin → SMTP Settings →
 * Internship) when one is set up, otherwise from the general account.
 */
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const row = (label: string, value: string) =>
  `<tr><td style="padding:6px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;white-space:nowrap;vertical-align:top">${label}</td>` +
  `<td style="padding:6px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a">${value}</td></tr>`;

function shell(title: string, body: string): string {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:600px;margin:0 auto">
    <div style="background:#081C2E;color:#fff;padding:20px 24px">
      <div style="font-size:16px;font-weight:700">${esc(title)}</div>
      <div style="font-size:11px;color:#38bdf8">${esc(COMPANY.name)}</div>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6">${body}</div>
  </div>`;
}

export type MailAttachment = { filename: string; content: Buffer; contentType: string };

/** Recipient meaning "the internship team inbox" (set on the Internship SMTP tab, else the company inbox). */
const TEAM = Symbol("team");

async function send(
  to: string | typeof TEAM,
  subject: string,
  html: string,
  opts: { replyTo?: string; attachments?: MailAttachment[] } = {}
): Promise<void> {
  const mailer = await getMailer("internship");
  if (!mailer) {
    console.warn(`Internship email skipped (SMTP not configured): ${subject}`);
    return;
  }
  const recipient = to === TEAM ? mailer.notifyEmail || COMPANY.email : to;
  if (!recipient) {
    console.warn(`Internship email skipped (no team inbox set): ${subject}`);
    return;
  }
  // Student replies: with its own internship account they go to that account
  // (its Reply-To, else its From address); otherwise to the company inbox.
  const replyTo = opts.replyTo ?? (mailer.profile === "internship" ? undefined : COMPANY.email || undefined);
  await mailer.send({ to: recipient, subject, html, replyTo, attachments: opts.attachments });
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

const summaryTable = (r: Registration) =>
  `<table style="width:100%;border-collapse:collapse;font-size:13px">${[
    row("Registration no.", `<strong>${esc(r.registrationNo)}</strong>`),
    row("Name", esc(r.name)),
    row("Track", esc(r.domain)),
    row("Mode", esc(r.mode)),
    row("Amount paid", `₹${r.payment.amount}`),
    row("Payment ID", esc(r.payment.paymentId ?? "—")),
    r.payment.paidAt ? row("Paid on", esc(fmtDate(r.payment.paidAt))) : "",
  ].join("")}</table>`;

/** Team inbox: a new paid registration. */
export async function notifyTeamOfRegistration(r: Registration, attachments: MailAttachment[] = []): Promise<void> {
  const body = `<table style="width:100%;border-collapse:collapse;font-size:13px">${[
    row("Registration no.", `<strong>${esc(r.registrationNo)}</strong>`),
    row("Name", esc(r.name)),
    row("Email", `<a href="mailto:${esc(r.email)}" style="color:#0242a2">${esc(r.email)}</a>`),
    row("Phone", `${esc(r.phone)}${r.altPhone ? ` · alt ${esc(r.altPhone)}` : ""}`),
    row("Gender", esc(r.gender)),
    row("City / state", `${esc(r.city)}, ${esc(r.state)}`),
    row("College", `${esc(r.collegeName)}${r.collegeIsCustom ? " <em>(custom entry)</em>" : ""}`),
    row("Course / batch", `${esc(r.course)} · ${esc(r.batch)}`),
    row("Enrolment no.", esc(r.enrolmentNo)),
    row("Percentage / grade", esc(r.percentage)),
    row("Track / mode", `${esc(r.domain)} · ${esc(r.mode)}`),
    row("Payment", `₹${r.payment.amount} · ${esc(r.payment.paymentId ?? "—")}${r.payment.method ? ` · ${esc(r.payment.method)}` : ""}`),
    r.location ? row("Location", esc(r.location.label)) : "",
  ].join("")}</table><p style="margin-top:16px">Paid via Razorpay. The college ID card is attached. Allot a batch in the admin panel under <strong>Internships</strong>.</p>`;
  await send(TEAM, `New internship registration: ${r.name} (${r.registrationNo})`, shell("New internship registration", body), {
    replyTo: r.email,
    attachments,
  });
}

/** Student: payment successful (receipt). */
export async function sendPaymentReceipt(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.firstName)},</p>
    <p>Thank you for registering for the ${esc(r.domain)} internship. Your payment of <strong>₹${r.payment.amount}</strong> was successful. This email is your registration receipt.</p>
    ${summaryTable(r)}
    <p style="margin-top:16px">Next, you will receive your batch allotment and class routine, followed by your ${esc(ENGINEERS_CLINIC.name)} login details. Please quote your registration number in any communication with us.</p>`;
  await send(r.email, `Payment successful: ${r.registrationNo}`, shell("Registration confirmed", body));
}

/** Student: batch allotted. */
export async function sendBatchAllotted(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.firstName)},</p>
    <p>You have been allotted to ${r.batchName ? `<strong>${esc(r.batchName)}</strong>` : "a batch"} for ${esc(r.domain)} (${esc(r.mode)}).</p>
    ${summaryTable(r)}
    <p style="margin-top:16px">Your class routine and ${esc(ENGINEERS_CLINIC.name)} login details will follow from our team.</p>`;
  await send(r.email, `Batch allotted: ${r.registrationNo}`, shell("Batch allotted", body));
}

/** Student: registration not accepted. */
export async function sendRegistrationRejected(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.firstName)},</p>
    <p>We are unable to accept your internship registration <strong>${esc(r.registrationNo)}</strong>.</p>
    ${r.rejectionReason ? `<p style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px">${esc(r.rejectionReason)}</p>` : ""}
    ${r.payment.paymentId ? "<p>If a refund applies, our team will process it to your original payment method.</p>" : ""}
    <p>If you have any questions, just reply to this email.</p>`;
  await send(r.email, `Registration update: ${r.registrationNo}`, shell("Registration not accepted", body));
}

/**
 * Student: certificate of completion, PDF attached. Unlike the other student
 * emails this one throws (not configured / SMTP error), so the admin's batch
 * send can show which students failed.
 */
export async function sendCertificateEmail(r: Registration, pdf: Uint8Array, note = ""): Promise<void> {
  const mailer = await getMailer("internship");
  if (!mailer) throw new Error(SMTP_NOT_CONFIGURED);
  const body = `<p>Hi ${esc(r.firstName)},</p>
    <p>Congratulations on completing the <strong>${esc(r.domain)}</strong> internship${r.batchName ? ` (${esc(r.batchName)})` : ""} with ${esc(COMPANY.name)}.</p>
    <p>Your certificate of completion is attached to this email.</p>
    ${note ? `<p style="white-space:pre-wrap">${esc(note)}</p>` : ""}
    <table style="width:100%;border-collapse:collapse;font-size:13px">${[
      row("Name", esc(r.name)),
      row("Registration no.", esc(r.registrationNo)),
      row("Certificate ID", `<strong>${esc(r.certificateId ?? "")}</strong>`),
    ].join("")}</table>
    <p style="margin-top:16px">We wish you all the best. If anything on the certificate is wrong, just reply to this email.</p>`;
  await mailer.send({
    to: r.email,
    subject: `Your internship certificate: ${r.domain}`,
    html: shell("Certificate of completion", body),
    replyTo: mailer.profile === "internship" ? undefined : COMPANY.email || undefined,
    attachments: [
      { filename: `Certificate-${r.registrationNo}.pdf`, content: Buffer.from(pdf), contentType: "application/pdf" },
    ],
  });
}
