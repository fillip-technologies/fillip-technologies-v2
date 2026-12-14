import "server-only";

import { dbConnect } from "@/lib/db";
import { SiteContentModel } from "@/server/db/models";
import { invalidateSnapshot, snapshotRead } from "@/server/content/snapshot-cache";
import { AD_SETTINGS_KEY, DEFAULT_AD_SETTINGS, type AdSettings } from "@/data/ad-landing/settings";

const CACHE_KEY = "adsettings";

/** Stored settings over the defaults. Once saved, an empty id stays empty:
 * that is how a tag is switched off. */
function normalize(data: unknown): AdSettings {
  if (!data || typeof data !== "object") return DEFAULT_AD_SETTINGS;
  const d = data as Record<string, unknown>;
  const out = { ...DEFAULT_AD_SETTINGS };
  for (const key of Object.keys(out) as (keyof AdSettings)[]) {
    if (typeof d[key] === "string") out[key] = d[key] as string;
  }
  return out;
}

/** Tracking and contact settings for the ad pages. */
export async function getAdSettings(): Promise<AdSettings> {
  return snapshotRead(
    CACHE_KEY,
    async () => {
      await dbConnect();
      const row = await SiteContentModel.findOne({ key: AD_SETTINGS_KEY }).lean();
      return normalize(row?.data);
    },
    DEFAULT_AD_SETTINGS
  );
}

/** Whether the settings were ever saved (before that, defaults apply). */
export async function adSettingsSaved(): Promise<boolean> {
  await dbConnect();
  return Boolean(await SiteContentModel.exists({ key: AD_SETTINGS_KEY }));
}

export async function saveAdSettingsRow(settings: AdSettings): Promise<void> {
  await dbConnect();
  await SiteContentModel.updateOne(
    { key: AD_SETTINGS_KEY },
    { $set: { data: settings, updated_at: new Date() } },
    { upsert: true }
  );
  await invalidateSnapshot(CACHE_KEY);
}
