// Framework-neutral (no server-only): shared by server code and the admin UI.

export const REGISTRATION_AMOUNT = 500; // INR, mirrors REGISTRATION_FEE in the UI copy

export const REGISTRATION_STATUSES = ["pending", "verified", "rejected", "batch_allotted"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
  batch_allotted: "Batch allotted",
};

/** Which statuses an admin may move a registration to, from each status. */
export const STATUS_TRANSITIONS: Record<RegistrationStatus, readonly RegistrationStatus[]> = {
  pending: ["verified", "rejected"],
  verified: ["batch_allotted", "rejected", "pending"],
  rejected: ["pending", "verified"],
  batch_allotted: ["verified"],
};

export const COLLEGE_NAME_MAX = 150;
