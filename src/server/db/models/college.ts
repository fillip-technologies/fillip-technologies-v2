import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Colleges offered in the internship registration dropdown. Seeded/admin-added
 * colleges are `approved`; names students type in themselves are stored as
 * `pending` until an admin approves, renames or merges them.
 */
const collegeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    // Lowercased, punctuation-stripped, space-collapsed name. Unique, so
    // "A.B.C. College" and "abc college" cannot both exist.
    normalized_name: { type: String, required: true },
    city: { type: String, default: null },
    state: { type: String, default: null },
    status: { type: String, required: true, enum: ["approved", "pending"], default: "pending" },
    source: { type: String, required: true, enum: ["seed", "admin", "user"], default: "user" },
    usage_count: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now },
  },
  { collection: "colleges", versionKey: false }
);
collegeSchema.index({ normalized_name: 1 }, { unique: true });
collegeSchema.index({ status: 1, normalized_name: 1 });

export type CollegeDoc = InferSchemaType<typeof collegeSchema>;
export const CollegeModel: Model<CollegeDoc> =
  (models.College as Model<CollegeDoc>) ?? model<CollegeDoc>("College", collegeSchema);
