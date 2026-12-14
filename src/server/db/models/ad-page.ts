import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Paid-ads landing pages, managed from Admin → Ad Pages and served at
 * /lp/<service>/<slug>. The service content itself (benefits, packages, FAQ…)
 * lives in code under src/data/ad-landing/services; a page stores only which
 * service and design it uses plus the fields it overrides.
 */
const adPageSchema = new Schema(
  {
    /** Service key from src/data/ad-landing/services, e.g. "website-designing". */
    service: { type: String, required: true },
    /** Last URL segment, e.g. "a" or "diwali-offer". */
    slug: { type: String, required: true },
    design: { type: String, required: true, enum: ["a", "b"] },
    status: { type: String, required: true, enum: ["live", "paused"], default: "live" },
    /** Internal name shown in the admin only. */
    label: { type: String, default: "" },
    /** AdPageOverrides: only the fields this page changes. */
    overrides: { type: Schema.Types.Mixed, default: {} },
    /** Earlier slugs of this page. Visiting one forwards to the current URL,
     * so renaming a page doesn't break an ad that still links to it. */
    previous_slugs: { type: [String], default: [] },
    created_at: { type: Date, required: true, default: Date.now },
    updated_at: { type: Date, required: true, default: Date.now },
  },
  { collection: "ad_pages", versionKey: false, minimize: false }
);

adPageSchema.index({ service: 1, slug: 1 }, { unique: true });
adPageSchema.index({ service: 1, previous_slugs: 1 });

export type AdPageDoc = InferSchemaType<typeof adPageSchema>;
export const AdPageModel: Model<AdPageDoc> =
  (models.AdPage as Model<AdPageDoc>) ?? model<AdPageDoc>("AdPage", adPageSchema);
