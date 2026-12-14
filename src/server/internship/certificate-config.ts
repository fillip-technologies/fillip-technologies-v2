// Plain module (client-safe): certificate settings shape, defaults and text tokens.

/** Per-track replacements for the signature area. Empty = use the default. */
export type TrackCertificateOverride = {
  leftLabel: string;
  rightLabel: string;
  leftSignature: string;
  rightSignature: string;
};
export const EMPTY_TRACK_OVERRIDE: TrackCertificateOverride = { leftLabel: "", rightLabel: "", leftSignature: "", rightSignature: "" };

export type CertificateSettings = {
  title: string;
  preface: string;
  /** Tokens: {name} {programme} {date} {certificateId} */
  body: string;
  /** Placeholders in the text that are printed underlined, e.g. ["programme"]. */
  underline: string[];
  /** Accent colour of the title and name, as #rrggbb. */
  accentColor: string;
  leftLabel: string;
  rightLabel: string;
  /** Optional signature images (PNG/JPG data URLs) drawn above each line. */
  leftSignature: string;
  rightSignature: string;
  idLabel: string;
  showMedal: boolean;
  /** Signature overrides by track id. */
  tracks: Record<string, TrackCertificateOverride>;
};

export const DEFAULT_CERTIFICATE_SETTINGS: CertificateSettings = {
  title: "CERTIFICATE OF COMPLETION",
  preface: "THIS CERTIFIES THAT",
  body: "He/She has demonstrated strong dedication, actively participated in the {programme} training, and consistently performed with sincerity throughout the program.",
  underline: [],
  accentColor: "#1f6190",
  leftLabel: "Date: {date}",
  rightLabel: "Authorized Signatory",
  leftSignature: "",
  rightSignature: "",
  idLabel: "Certificate ID",
  showMedal: true,
  tracks: {},
};

export const BODY_PLACEHOLDERS = [
  { key: "programme", label: "{programme}" },
  { key: "name", label: "{name}" },
  { key: "date", label: "{date}" },
  { key: "certificateId", label: "{certificateId}" },
] as const;

export const CERTIFICATE_SETTINGS_KEY = "internship_certificate_settings";
export const SIGNATURE_MAX_BYTES = 400 * 1024;
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
export const SIGNATURE_DATA_URL = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;

export const CERTIFICATE_TEXT_LIMITS = { title: 80, preface: 80, body: 400, leftLabel: 60, rightLabel: 60, idLabel: 40 } as const;

export function fillTokens(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? values[k] : m));
}

/** The settings to print for a student's track: track overrides win over the defaults where filled in. */
export function settingsForTrack(settings: CertificateSettings, trackId: string): CertificateSettings {
  const o = settings.tracks[trackId];
  if (!o) return settings;
  return {
    ...settings,
    leftLabel: o.leftLabel || settings.leftLabel,
    rightLabel: o.rightLabel || settings.rightLabel,
    leftSignature: o.leftSignature || settings.leftSignature,
    rightSignature: o.rightSignature || settings.rightSignature,
  };
}
