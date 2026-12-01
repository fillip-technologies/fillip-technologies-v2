import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const adminPasswordResetSchema = new Schema(
  {
    admin_email: { type: String, required: true, lowercase: true, index: true },
    sent_to: { type: String, required: true, lowercase: true },
    otp_hash: { type: String, required: true },
    attempts: { type: Number, required: true, default: 0 },
    expires_at: { type: Date, required: true },
    consumed_at: { type: Date, default: null },
    created_at: { type: Date, required: true, default: Date.now },
  },
  { collection: "admin_password_resets", versionKey: false }
);

// Automatically purge expired OTP records in MongoDB.
adminPasswordResetSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export type AdminPasswordResetDoc = InferSchemaType<typeof adminPasswordResetSchema>;
export const AdminPasswordResetModel: Model<AdminPasswordResetDoc> =
  (models.AdminPasswordReset as Model<AdminPasswordResetDoc>) ??
  model<AdminPasswordResetDoc>("AdminPasswordReset", adminPasswordResetSchema);
