import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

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
    last_course: { type: String, required: true },
    percentage: { type: String, required: true }, // percentage or letter grade, as entered

    // College ID card upload (Cloudinary raw file), or null if storage failed /
    // isn't configured (the card is still attached to the team email).
    id_card: { type: Schema.Types.Mixed, default: null }, // { url, filename, type }

    track_id: { type: String, required: true },
    domain: { type: String, required: true }, // track title
    mode: { type: String, required: true },

    terms_accepted_at: { type: Date, required: true },

    payment: {
      transaction_id: { type: String, required: true },
      // Upper-cased transaction id used for the unique index (dedupe).
      transaction_key: { type: String, required: true },
      reference: { type: String, default: null },
      date: { type: String, required: true }, // YYYY-MM-DD as entered
      amount: { type: Number, required: true },
    },

    // pending -> verified | rejected -> batch_allotted
    status: {
      type: String,
      required: true,
      enum: ["pending", "verified", "rejected", "batch_allotted"],
      default: "pending",
    },
    admin_notes: { type: String, default: null },
    rejection_reason: { type: String, default: null },
    verified_by: { type: String, default: null },
    verified_at: { type: Date, default: null },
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
registrationSchema.index({ "payment.transaction_key": 1 }, { unique: true });
registrationSchema.index({ created_at: -1 });
registrationSchema.index({ status: 1, deleted_at: 1 });
registrationSchema.index({ email: 1, domain: 1 });

export type InternshipRegistrationDoc = InferSchemaType<typeof registrationSchema>;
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
