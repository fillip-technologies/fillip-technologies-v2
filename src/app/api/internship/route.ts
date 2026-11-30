import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { TRACKS } from "@/components/internship/constants";
import { ID_CARD_MAX_BYTES, ID_CARD_TYPES, registrationSchema } from "@/server/internship/schema";
import { resolveCollege } from "@/server/internship/colleges";
import {
  assertNotDuplicate,
  DuplicateRegistrationError,
  setRegistrationOrder,
  upsertUnpaidRegistration,
  type IdCardFile,
} from "@/server/internship/queries";
import { REGISTRATION_AMOUNT_PAISE } from "@/server/internship/constants";
import { createOrder, isRazorpayConfigured, razorpayKeyId } from "@/server/razorpay";
import { CollegeModel } from "@/server/db/models";
import { parseClientLocation } from "@/server/contact/schema";
import { resolveLeadLocation } from "@/server/contact/geo";
import { isCloudinaryConfigured, uploadBuffer } from "@/server/cloudinary";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

// Each registration writes a record, uploads a file, may create a college and opens a Razorpay order.
const MAX_SUBMISSIONS = 5;
const WINDOW_MS = 10 * 60 * 1000;

const fieldError = (field: string, message: string, status = 422) =>
  NextResponse.json({ ok: false, message, errors: { [field]: [message] } }, { status });

// POST /api/internship: public. Save an (unpaid) internship registration and
// open a Razorpay order for the fee (multipart: fields + `idCard` file). The
// browser then runs Razorpay Checkout and confirms via /api/internship/verify.
export async function POST(request: Request) {
  if (!isRazorpayConfigured()) {
    console.error("POST /api/internship: Razorpay keys are not set.");
    return NextResponse.json(
      { ok: false, message: "Online payment is temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }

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
    await assertNotDuplicate({ email: data.email, domain });

    // Store the ID card on Cloudinary (raw, served to admins via an authenticated
    // proxy); if that isn't possible, keep the bytes in the database instead.
    const fileMeta = { filename: idCard.name || `id-card.${ext}`, type: idCard.type };
    let idCardFile: IdCardFile = { url: null, ...fileMeta };
    let idCardBlob: Buffer | null = idCardBytes;
    if (isCloudinaryConfigured) {
      try {
        const { secure_url } = await uploadBuffer(idCardBytes, {
          resource_type: "raw",
          folder: "fillip/internship-id-cards",
          public_id: `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`,
          use_filename: false,
          unique_filename: false,
        });
        idCardFile = { url: secure_url, ...fileMeta };
        idCardBlob = null;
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

    const registration = await upsertUnpaidRegistration(data, college, {
      domain,
      idCard: idCardFile,
      idCardBlob,
      location,
      ip: ip === "unknown" ? null : ip,
    });

    // Popularity signal for dropdown ordering. Best-effort.
    CollegeModel.updateOne({ _id: college.id }, { $inc: { usage_count: 1 } }).catch(() => {});

    // Reuse the order of a retried registration so a payment made on it still matches.
    let orderId = registration.payment.orderId;
    if (!orderId) {
      const order = await createOrder({
        amount: REGISTRATION_AMOUNT_PAISE,
        receipt: registration.registrationNo,
        notes: { registration_no: registration.registrationNo, registration_id: registration.id, track: domain },
      });
      orderId = order.id;
      await setRegistrationOrder(registration.id, orderId);
    }

    return NextResponse.json(
      {
        ok: true,
        registrationNo: registration.registrationNo,
        checkout: {
          key: razorpayKeyId(),
          orderId,
          amount: REGISTRATION_AMOUNT_PAISE,
          currency: "INR",
          description: `Internship registration: ${domain}`,
          prefill: { name: registration.name, email: registration.email, contact: registration.phone },
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DuplicateRegistrationError) {
      return NextResponse.json({ ok: false, message: err.message, errors: { email: [err.message] } }, { status: 409 });
    }
    console.error("POST /api/internship failed:", err);
    return NextResponse.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
