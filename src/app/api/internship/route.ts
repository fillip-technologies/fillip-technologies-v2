import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { TRACKS } from "@/components/internship/constants";
import { ID_CARD_MAX_BYTES, ID_CARD_TYPES, registrationSchema } from "@/server/internship/schema";
import { resolveCollege } from "@/server/internship/colleges";
import {
  assertNotDuplicate,
  createRegistration,
  DuplicateRegistrationError,
  type IdCardFile,
} from "@/server/internship/queries";
import { notifyTeamOfRegistration, sendRegistrationReceived } from "@/server/internship/mail";
import { CollegeModel } from "@/server/db/models";
import { parseClientLocation } from "@/server/contact/schema";
import { resolveLeadLocation } from "@/server/contact/geo";
import { isCloudinaryConfigured, uploadBuffer } from "@/server/cloudinary";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

// Each registration writes a record, uploads a file, may create a college and sends emails.
const MAX_SUBMISSIONS = 5;
const WINDOW_MS = 10 * 60 * 1000;

const fieldError = (field: string, message: string, status = 422) =>
  NextResponse.json({ ok: false, message, errors: { [field]: [message] } }, { status });

// POST /api/internship: public. Create an internship registration (multipart: fields + `idCard` file).
export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = await rateLimit(`internship:${ip}`, MAX_SUBMISSIONS, WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, message: "Too many submissions. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "Expected multipart form data." }, { status: 400 });
  }
  // FormData.get() returns null for absent fields; coerce so validation gives real messages.
  const str = (key: string): string => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };

  const parsed = registrationSchema.safeParse({
    trackId: str("trackId"),
    mode: str("mode"),
    collegeId: str("collegeId"),
    college: str("college"),
    course: str("course"),
    batch: str("batch"),
    enrolment: str("enrolment"),
    firstName: str("firstName"),
    middleName: str("middleName"),
    lastName: str("lastName"),
    phone: str("phone"),
    altPhone: str("altPhone"),
    email: str("email"),
    gender: str("gender"),
    state: str("state"),
    city: str("city"),
    lastCourse: str("lastCourse"),
    percentage: str("percentage"),
    agreed: str("agreed") === "true",
    transactionId: str("transactionId"),
    reference: str("reference"),
    date: str("date"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Please fix the highlighted fields.", errors: z.flattenError(parsed.error).fieldErrors },
      { status: 422 }
    );
  }
  const data = parsed.data;
  const domain = TRACKS.find((t) => t.id === data.trackId)!.title;

  // College ID card: required, validated here (it arrives as a file).
  const idCard = form.get("idCard");
  if (!(idCard instanceof File) || idCard.size === 0) return fieldError("idCard", "Upload your college ID card.");
  const ext = ID_CARD_TYPES.get(idCard.type);
  if (!ext) return fieldError("idCard", "Use a JPG, PNG or PDF file.", 415);
  if (idCard.size > ID_CARD_MAX_BYTES) {
    return fieldError("idCard", `File must be smaller than ${ID_CARD_MAX_BYTES / 1024 / 1024} MB.`, 413);
  }
  const idCardBytes = Buffer.from(await idCard.arrayBuffer());

  try {
    // Reject duplicates before uploading or touching colleges, so a refused request leaves nothing behind.
    await assertNotDuplicate({ email: data.email, transactionId: data.transactionId, domain });

    // Store the ID card on Cloudinary (raw, served to admins via an authenticated proxy).
    // Not fatal: it is also attached to the team email below.
    let idCardFile: IdCardFile | null = null;
    if (isCloudinaryConfigured) {
      try {
        const { secure_url } = await uploadBuffer(idCardBytes, {
          resource_type: "raw",
          folder: "fillip/internship-id-cards",
          public_id: `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`,
          use_filename: false,
          unique_filename: false,
        });
        idCardFile = { url: secure_url, filename: idCard.name || `id-card.${ext}`, type: idCard.type };
      } catch (err) {
        console.error("Internship ID card upload failed:", err);
      }
    }

    const college = await resolveCollege({ collegeId: data.collegeId, college: data.college });

    let clientLocation: unknown = null;
    try {
      clientLocation = JSON.parse(str("location") || "null");
    } catch {
      /* ignore malformed location */
    }
    const location = await resolveLeadLocation(parseClientLocation(clientLocation), request);

    const registration = await createRegistration(data, college, {
      domain,
      idCard: idCardFile,
      location,
      ip: ip === "unknown" ? null : ip,
    });

    // Popularity signal for dropdown ordering. Best-effort.
    CollegeModel.updateOne({ _id: college.id }, { $inc: { usage_count: 1 } }).catch(() => {});

    // Emails are best-effort: the registration is saved, a mail failure must not fail it.
    const safeName = registration.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "student";
    await Promise.allSettled([
      notifyTeamOfRegistration(registration, [
        { filename: `id-card-${safeName}.${ext}`, content: idCardBytes, contentType: idCard.type },
      ]),
      sendRegistrationReceived(registration),
    ]).then((results) => {
      for (const r of results) if (r.status === "rejected") console.error("Internship email failed:", r.reason);
    });

    return NextResponse.json({ ok: true, registrationNo: registration.registrationNo }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicateRegistrationError) {
      const errors = err.field === "transactionId" ? { transactionId: [err.message] } : { email: [err.message] };
      return NextResponse.json({ ok: false, message: err.message, errors }, { status: 409 });
    }
    console.error("POST /api/internship failed:", err);
    return NextResponse.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
