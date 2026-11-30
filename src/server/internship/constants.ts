// Framework-neutral (no server-only): shared by server code and the admin UI.

export const REGISTRATION_AMOUNT = 500; // INR, mirrors REGISTRATION_FEE in the UI copy

export const REGISTRATION_AMOUNT_PAISE = REGISTRATION_AMOUNT * 100;

/**
 * unpaid -> paid (Razorpay) -> batch_allotted. `rejected` is an admin decision
 * (e.g. ineligible; any refund is handled on the Razorpay dashboard).
 */
export const REGISTRATION_STATUSES = ["unpaid", "paid", "batch_allotted", "rejected"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  unpaid: "Payment pending",
  paid: "Paid",
  batch_allotted: "Batch allotted",
  rejected: "Rejected",
};

/** Statuses an admin may move a registration to, from each status. Paid only ever comes from Razorpay. */
export const STATUS_TRANSITIONS: Record<RegistrationStatus, readonly RegistrationStatus[]> = {
  unpaid: ["rejected"],
  paid: ["batch_allotted", "rejected"],
  batch_allotted: ["paid", "rejected"],
  rejected: [], // restored by "Undo reject" to paid/unpaid depending on payment (see actions)
};

export const COLLEGE_NAME_MAX = 150;
