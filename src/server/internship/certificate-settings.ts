import "server-only";
import { dbConnect } from "@/lib/db";
import { SiteContentModel } from "@/server/db/models";
import {
  BODY_PLACEHOLDERS,
  CERTIFICATE_SETTINGS_KEY,
  DEFAULT_CERTIFICATE_SETTINGS,
  EMPTY_TRACK_OVERRIDE,
  HEX_COLOR,
  SIGNATURE_DATA_URL,
  type CertificateSettings,
} from "./certificate-config";

/** Stored settings over the defaults; invalid stored values fall back to the default. */
function normalize(data: unknown): CertificateSettings {
  const out = { ...DEFAULT_CERTIFICATE_SETTINGS };
  if (!data || typeof data !== "object") return out;
  const d = data as Record<string, unknown>;
  for (const key of Object.keys(out) as (keyof CertificateSettings)[]) {
    if (key === "tracks" || key === "underline") continue;
    const def = out[key];
    if (typeof def === "boolean") {
      if (typeof d[key] === "boolean") (out[key] as boolean) = d[key] as boolean;
    } else if (typeof d[key] === "string") (out[key] as string) = d[key] as string;
  }
  out.underline = Array.isArray(d.underline)
    ? (d.underline as unknown[]).filter((k): k is string => BODY_PLACEHOLDERS.some((p) => p.key === k))
    : [];
  if (!HEX_COLOR.test(out.accentColor)) out.accentColor = DEFAULT_CERTIFICATE_SETTINGS.accentColor;
  for (const k of ["leftSignature", "rightSignature"] as const) {
    if (out[k] && !SIGNATURE_DATA_URL.test(out[k])) out[k] = "";
  }
  out.tracks = {};
  if (d.tracks && typeof d.tracks === "object") {
    for (const [id, raw] of Object.entries(d.tracks as Record<string, unknown>)) {
      if (!raw || typeof raw !== "object") continue;
      const o = { ...EMPTY_TRACK_OVERRIDE };
      for (const k of Object.keys(o) as (keyof typeof o)[]) {
        const v = (raw as Record<string, unknown>)[k];
        if (typeof v === "string") o[k] = v;
      }
      for (const k of ["leftSignature", "rightSignature"] as const) {
        if (o[k] && !SIGNATURE_DATA_URL.test(o[k])) o[k] = "";
      }
      out.tracks[id] = o;
    }
  }
  return out;
}

export async function getCertificateSettings(): Promise<CertificateSettings> {
  await dbConnect();
  const row = await SiteContentModel.findOne({ key: CERTIFICATE_SETTINGS_KEY }).lean();
  return normalize(row?.data);
}

export async function saveCertificateSettingsRow(settings: CertificateSettings): Promise<void> {
  await dbConnect();
  await SiteContentModel.updateOne(
    { key: CERTIFICATE_SETTINGS_KEY },
    { $set: { data: settings, updated_at: new Date() } },
    { upsert: true }
  );
}
