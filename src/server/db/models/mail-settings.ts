import "server-only";
import { Schema, deleteModel, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * SMTP settings saved from the admin panel (/admin/settings/smtp). One row
 * per mail profile: key "smtp" (general) and "smtp:internship". Kept in its
 * own collection (not site_content) so it never ends up in the public content
 * snapshot. The password is stored encrypted
 * (see src/server/mail/crypto.ts), never in plain text.
 */
const mailSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    host: { type: String, required: true },
    port: { type: Number, required: true },
    security: { type: String, enum: ["starttls", "ssl", "none"], required: true },
    username: { type: String, required: true },
    password_enc: { type: String, required: true },
    from_name: { type: String, default: "" },
    from_email: { type: String, default: "" },
    reply_to: { type: String, default: "" },
    // Internship profile only: inbox for new-registration notifications.
    notify_email: { type: String, default: "" },
    send_delay_seconds: { type: Number, default: 2 },
    daily_limit: { type: Number, default: 450 },
    updated_by: { type: String, default: null },
    updated_at: { type: Date, required: true, default: Date.now },
  },
  { collection: "mail_settings", versionKey: false }
);

export type MailSettingsDoc = InferSchemaType<typeof mailSettingsSchema>;
// In dev, hot reload can keep a model compiled from an older schema (new fields get silently dropped).
if (models.MailSettings && !models.MailSettings.schema.path("notify_email")) {
  deleteModel("MailSettings");
}
export const MailSettingsModel: Model<MailSettingsDoc> =
  (models.MailSettings as Model<MailSettingsDoc>) ??
  model<MailSettingsDoc>("MailSettings", mailSettingsSchema);
