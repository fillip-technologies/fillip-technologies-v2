import "server-only";
import { COMPANY } from "@/data/pricing";
import type { DirectMailInput } from "./schema";
import { requireMailer } from "./transport";

/** A file to attach to a direct mail (built from the uploaded FormData files). */
export type MailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Wrap the plain-text body in the branded email shell, preserving line breaks. */
function buildHtml(message: string): string {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:600px;margin:0 auto">
    <div style="background:#081C2E;color:#fff;padding:20px 24px">
      <div style="font-size:16px;font-weight:700">${esc(COMPANY.name)}</div>
      ${COMPANY.tagline ? `<div style="font-size:11px;color:#38bdf8">${esc(COMPANY.tagline)}</div>` : ""}
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(message)}</div>
  </div>`;
}

/**
 * Send a one-off email from the admin panel to one or more clients. Throws if
 * SMTP isn't configured (surfaced to the admin as an error message).
 */
export async function sendDirectMail(
  input: DirectMailInput,
  attachments: MailAttachment[] = []
): Promise<void> {
  const mailer = await requireMailer();

  // Merge the admin's Bcc list with the optional company copy.
  const bcc = [...input.bcc];
  if (input.bccCompany && COMPANY.email) bcc.push(COMPANY.email);

  await mailer.send({
    to: input.to,
    cc: input.cc.length ? input.cc : undefined,
    bcc: bcc.length ? bcc : undefined,
    replyTo: COMPANY.email || undefined,
    subject: input.subject,
    text: input.message,
    html: buildHtml(input.message),
    attachments: attachments.length ? attachments : undefined,
  });
}
