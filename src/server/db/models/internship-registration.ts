import "server-only";
import { Schema, deleteModel, model, models, type InferSchemaType, type Model } from "mongoose";

const registrationSchema = new Schema(
  {
    // Human-readable id quoted in emails/receipts, e.g. FT-INT-0001.
    registration_no: { type: String, required: true },

    // Full name ("First Middle Last") plus the parts as entered.
    name: { type: String, required: true },
    first_name: { type: String, required: true },
    middle_name: { type: String, default: null },
    last_name: { type: String, default: null },
    phone: { type: String, required: true },
    alt_phone: { type: String, default: null },
    email: { type: String, required: true }, // stored lower-cased
    gender: { type: String, required: true },
    state: { type: String, required: true },
    city: { type: String, required: true },

    // College: `college_id` is null for a custom (typed-in) college that did
    // not match an existing record. `college_name` is a snapshot so the
    // registration stays correct if the college is later renamed or merged.
    college_id: { type: Schema.Types.ObjectId, ref: "College", default: null },
    college_name: { type: String, required: true },
    college_is_custom: { type: Boolean, default: false },
    course: { type: String, required: true },
    batch: { type: String, required: true },
    enrolment_no: { type: String, required: true },
    percentage: { type: String, required: true }, // percentage or letter grade, as entered

    // College ID card: Cloudinary raw file (url), or url null with the bytes in id_card_blob.
    id_card: { type: Schema.Types.Mixed, default: null }, // { url | null, filename, type }
    // Fallback copy of the ID card when Cloudinary is unavailable. Never sent to the browser.
    id_card_blob: { type: Buffer, default: null },

    track_id: { type: String, required: true },
    domain: { type: String, required: true }, // track title
    mode: { type: String, required: true },

    terms_accepted_at: { type: Date, required: true },

    // Razorpay. The order is created at registration; payment fields are filled
    // once the payment is confirmed (checkout callback, webhook or admin sync).
    payment: {
      amount: { type: Number, required: true }, // INR
      currency: { type: String, default: "INR" },
      razorpay_order_id: { type: String, default: null },
      razorpay_payment_id: { type: String, default: null },
      method: { type: String, default: null }, // upi / card / netbanking / wallet ...
      paid_at: { type: Date, default: null },
      confirmed_via: { type: String, default: null }, // checkout | webhook | admin-sync
    },

    status: {
      type: String,
      required: true,
      enum: ["unpaid", "paid", "batch_allotted", "rejected"],
      default: "unpaid",
    },
    // Certificate of completion id, entered by an admin and printed on the PDF.
    certificate_id: { type: String, default: null },
    // When the certificate PDF was last emailed to the student (batch certificate mail).
    certificate_sent_at: { type: Date, default: null },
    admin_notes: { type: String, default: null },
    rejection_reason: { type: String, default: null },
    // Admin who last changed the status (reject / batch allotment).
    reviewed_by: { type: String, default: null },
    reviewed_at: { type: Date, default: null },
    batch_name: { type: String, default: null },

    location: { type: Schema.Types.Mixed, default: null },
    ip: { type: String, default: null },

    created_at: { type: Date, required: true, default: Date.now },
    // Soft-delete timestamp (Bin). Null/absent = active.
    deleted_at: { type: Date, default: null },
  },
  { collection: "internship_registrations", versionKey: false }
);
registrationSchema.index({ registration_no: 1 }, { unique: true });
registrationSchema.index(
  { "payment.razorpay_order_id": 1 },
  { unique: true, partialFilterExpression: { "payment.razorpay_order_id": { $type: "string" } } }
);
registrationSchema.index(
  { "payment.razorpay_payment_id": 1 },
  { unique: true, partialFilterExpression: { "payment.razorpay_payment_id": { $type: "string" } } }
);
registrationSchema.index(
  { certificate_id: 1 },
  { unique: true, partialFilterExpression: { certificate_id: { $type: "string" } } }
);
registrationSchema.index({ created_at: -1 });
registrationSchema.index({ status: 1, deleted_at: 1 });
registrationSchema.index({ email: 1, domain: 1 });

export type InternshipRegistrationDoc = InferSchemaType<typeof registrationSchema>;
// In dev, hot reload can keep a model compiled from an older schema (new fields get silently dropped).
if (models.InternshipRegistration && !models.InternshipRegistration.schema.path("certificate_sent_at")) {
  deleteModel("InternshipRegistration");
}
export const InternshipRegistrationModel: Model<InternshipRegistrationDoc> =
  (models.InternshipRegistration as Model<InternshipRegistrationDoc>) ??
  model<InternshipRegistrationDoc>("InternshipRegistration", registrationSchema);

/* Atomic counter for registration numbers. */
const counterSchema = new Schema(
  { _id: { type: String, required: true }, seq: { type: Number, default: 0 } },
  { collection: "counters", versionKey: false }
);
export const CounterModel: Model<{ _id: string; seq: number }> =
  (models.Counter as Model<{ _id: string; seq: number }>) ??
  model<{ _id: string; seq: number }>("Counter", counterSchema);
