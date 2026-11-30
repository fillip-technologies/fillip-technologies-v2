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
    row("Payment", `₹${r.payment.amount} · ${esc(r.payment.paymentId ?? "—")}${r.payment.method ? ` · ${esc(r.payment.method)}` : ""}`),
    r.location ? row("Location", esc(r.location.label)) : "",
  ].join("")}</table><p style="margin-top:16px">Paid via Razorpay. The college ID card is attached. Allot a batch in the admin panel under <strong>Internships</strong>.</p>`;
  await send(
    COMPANY.email,
    `New internship registration: ${r.name} (${r.registrationNo})`,
    shell("New internship registration", body),
    r.email,
    attachments
  );
}

/** Student: payment successful (receipt). */
export async function sendPaymentReceipt(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.firstName)},</p>
    <p>Thank you for registering for the ${esc(r.domain)} internship. Your payment of <strong>₹${r.payment.amount}</strong> was successful. This email is your registration receipt.</p>
    ${summaryTable(r)}
    <p style="margin-top:16px">Next, you will receive your batch allotment and class routine, followed by your ${esc(ENGINEERS_CLINIC.name)} login details. Please quote your registration number in any communication with us.</p>`;
  await send(r.email, `Payment successful: ${r.registrationNo}`, shell("Registration confirmed", body), COMPANY.email || undefined);
}

/** Student: batch allotted. */
export async function sendBatchAllotted(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.firstName)},</p>
    <p>You have been allotted to ${r.batchName ? `<strong>${esc(r.batchName)}</strong>` : "a batch"} for ${esc(r.domain)} (${esc(r.mode)}).</p>
    ${summaryTable(r)}
    <p style="margin-top:16px">Your class routine and ${esc(ENGINEERS_CLINIC.name)} login details will follow from our team.</p>`;
  await send(r.email, `Batch allotted: ${r.registrationNo}`, shell("Batch allotted", body), COMPANY.email || undefined);
}

/** Student: registration not accepted. */
export async function sendRegistrationRejected(r: Registration): Promise<void> {
  const body = `<p>Hi ${esc(r.firstName)},</p>
    <p>We are unable to accept your internship registration <strong>${esc(r.registrationNo)}</strong>.</p>
    ${r.rejectionReason ? `<p style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px">${esc(r.rejectionReason)}</p>` : ""}
    ${r.payment.paymentId ? "<p>If a refund applies, our team will process it to your original payment method.</p>" : ""}
    <p>Please contact us${COMPANY.email ? ` at ${esc(COMPANY.email)}` : ""} if you have any questions.</p>`;
  await send(r.email, `Registration update: ${r.registrationNo}`, shell("Registration not accepted", body), COMPANY.email || undefined);
}
