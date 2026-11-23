import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { COMPANY } from "@/data/pricing";
import { ENGINEERS_CLINIC } from "@/components/internship/constants";
import type { Registration } from "./queries";

/**
 * Internship emails (team notification + student confirmations). All sends are
 * best-effort and no-op when SMTP isn't configured; callers must not let a
 * mail failure fail the request.
 */
const globalForMail = globalThis as unknown as { internshipTransporter?: Transporter };

function getTransporter(): Transporter | null {
  if (globalForMail.internshipTransporter) return globalForMail.internshipTransporter;
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const t = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
  globalForMail.internshipTransporter = t;
  return t;
}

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

async function send(to: string, subject: string, html: string, replyTo?: string, attachments?: MailAttachment[]): Promise<void> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`Internship email skipped (SMTP not configured): ${subject}`);
    return;
  }
  const from = process.env.SMTP_FROM || `${COMPANY.name} <${process.env.SMTP_USER}>`;
  await transporter.sendMail({ from, to, subject, html, replyTo, attachments });
}

const summaryTable = (r: Registration) =>
  `<table style="width:100%;border-collapse:collapse;font-size:13px">${[
    row("Registration no.", `<strong>${esc(r.registrationNo)}</strong>`),
    row("Name", esc(r.name)),
    row("Track", esc(r.domain)),
    row("Mode", esc(r.mode)),
    row("Transaction ID", esc(r.payment.transactionId)),
  ].join("")}</table>`;

/** Team inbox: a new registration needs payment verification. */
export async function notifyTeamOfRegistration(r: Registration, attachments: MailAttachment[] = []): Promise<void> {
  if (!COMPANY.email) return;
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
    row("Last passed", `${esc(r.lastCourse)} · ${esc(r.percentage)}`),
    row("Track / mode", `${esc(r.domain)} · ${esc(r.mode)}`),
    row("Transaction", `${esc(r.payment.transactionId)} (${esc(r.payment.date)})`),
    r.location ? row("Location", esc(r.location.label)) : "",
  ].join("")}</table><p style="margin-top:16px">The college ID card is attached. Verify the payment in the admin panel under <strong>Internships</strong>.</p>`;
  await send(
    COMPANY.email,
    `New internship registration: ${r.name} (${r.registrationNo})`,
    shell("New internship registration", body),
    r.email,
    attachments
  );
}

/** Student: registration received, payment under verification. */
export async function sendRegistrationReceived(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.name.split(/\s+/)[0])},</p>
    <p>Thanks for registering for the ${esc(r.domain)} internship. We have received your details and our team will verify your payment shortly.</p>
    ${summaryTable(r)}
    <p style="margin-top:16px">Please quote your registration number in any communication with us.</p>`;
  await send(r.email, `Registration received: ${r.registrationNo}`, shell("Registration received", body), COMPANY.email || undefined);
}

/** Student: payment verified (receipt). */
export async function sendPaymentVerified(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.name.split(/\s+/)[0])},</p>
    <p>Your payment of <strong>₹${r.payment.amount}</strong> has been verified. This email is your registration receipt.</p>
    ${summaryTable(r)}
    <p style="margin-top:16px">Next, you will receive your batch allotment and class routine, followed by your ${esc(ENGINEERS_CLINIC.name)} login details.</p>`;
  await send(r.email, `Payment verified: ${r.registrationNo}`, shell("Payment verified", body), COMPANY.email || undefined);
}

/** Student: batch allotted. */
export async function sendBatchAllotted(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.name.split(/\s+/)[0])},</p>
    <p>You have been allotted to ${r.batchName ? `<strong>${esc(r.batchName)}</strong>` : "a batch"} for ${esc(r.domain)} (${esc(r.mode)}).</p>
    ${summaryTable(r)}
    <p style="margin-top:16px">Your class routine and ${esc(ENGINEERS_CLINIC.name)} login details will follow from our team.</p>`;
  await send(r.email, `Batch allotted: ${r.registrationNo}`, shell("Batch allotted", body), COMPANY.email || undefined);
}

/** Student: payment could not be verified. */
export async function sendPaymentRejected(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.name.split(/\s+/)[0])},</p>
    <p>We could not verify the payment for registration <strong>${esc(r.registrationNo)}</strong>.</p>
    ${r.rejectionReason ? `<p style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px">${esc(r.rejectionReason)}</p>` : ""}
    <p>Please contact us${COMPANY.email ? ` at ${esc(COMPANY.email)}` : ""} or register again with the correct transaction details.</p>`;
  await send(r.email, `Payment could not be verified: ${r.registrationNo}`, shell("Payment not verified", body), COMPANY.email || undefined);
}
