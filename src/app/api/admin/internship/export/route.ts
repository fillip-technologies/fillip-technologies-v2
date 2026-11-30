import { NextResponse } from "next/server";
import { getSession } from "@/server/auth/session";
import { listRegistrationsForExport } from "@/server/internship/queries";
import { REGISTRATION_STATUSES, type RegistrationStatus } from "@/server/internship/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Guard against spreadsheet formula injection from student-typed text. */
function cell(value: string | number | null | undefined): string {
  let s = value == null ? "" : String(value);
  // Plain phone numbers like "+91 98765 43210" are safe; anything else starting with a formula character is not.
  if (/^[=+\-@\t\r]/.test(s) && !/^\+[\d\s()-]+$/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// GET /api/admin/internship/export: admin-only CSV of the filtered registrations.
export async function GET(request: Request) {
  if (!(await getSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = new URL(request.url).searchParams;
  const status = sp.get("status") ?? "";
  const rows = await listRegistrationsForExport({
    q: sp.get("q") ?? "",
    status: (REGISTRATION_STATUSES as readonly string[]).includes(status) ? (status as RegistrationStatus) : "",
    domain: sp.get("domain") ?? "",
    mode: sp.get("mode") ?? "",
    college: sp.get("college") === "custom" ? "custom" : sp.get("college") === "listed" ? "listed" : "",
    trashed: sp.get("trashed") === "1",
  });

  const header = [
    "Registration no", "Submitted (UTC)", "Name", "First name", "Middle name", "Last name", "Email", "Phone", "Alt phone",
    "Gender", "State", "City", "College", "Custom college", "Branch", "Batch year", "Enrolment no", "Last passed course",
    "Percentage / grade", "ID card on file", "Track", "Mode", "Amount", "Razorpay order ID",
    "Razorpay payment ID", "Payment method", "Paid at (UTC)", "Status", "Batch", "Reviewed by", "Rejection reason", "Notes",
  ];
  const lines = [header.map(cell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.registrationNo, r.createdAt, r.name, r.firstName, r.middleName, r.lastName, r.email, r.phone, r.altPhone,
        r.gender === "Prefer not to say" ? "" : r.gender, r.state, r.city, r.collegeName, r.collegeIsCustom ? "yes" : "no", r.course, r.batch, r.enrolmentNo,
        r.lastCourse, r.percentage, r.idCard ? "yes" : "no", r.domain, r.mode, r.payment.amount, r.payment.orderId,
        r.payment.paymentId, r.payment.method, r.payment.paidAt, r.status, r.batchName, r.reviewedBy, r.rejectionReason, r.adminNotes,
      ]
        .map(cell)
        .join(",")
    );
  }

  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="internship-registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
