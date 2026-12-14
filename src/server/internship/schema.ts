import { z } from "zod";
import {
  ACADEMIC_BATCHES,
  GENDERS,
  ID_CARD_MAX_MB,
  INDIAN_STATES,
  MODES,
  TRACKS,
} from "@/components/internship/constants";
import { COLLEGE_NAME_MAX } from "./constants";

const PHONE_RE = /^[0-9+()\-\s]{10,16}$/;
/** Percentage (0–100, up to 2 decimals) or a letter grade such as A+ or O. Mirrors RegistrationFlow. */
const PERCENT_RE = /^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?|O|[A-F][+-]?)$/i;
const trimmed = (max: number) => z.string().trim().max(max);

/**
 * Text fields of POST /api/internship (multipart). Mirrors the client-side
 * RegistrationFlow rules. The college ID card arrives as a file and is checked
 * separately (see ID_CARD_TYPES / ID_CARD_MAX_BYTES).
 */
export const registrationSchema = z
  .object({
    trackId: z.enum(TRACKS.map((t) => t.id) as [string, ...string[]], { message: "Choose your internship track." }),
    mode: z.enum(MODES, { message: "Choose online or classroom." }),

    // Either an existing college's id, or a free-text name (custom entry).
    collegeId: z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .nullish()
      .or(z.literal("").transform(() => null)),
    college: trimmed(COLLEGE_NAME_MAX).default(""),
    course: trimmed(80).min(1, "Enter the course you are pursuing."),
    batch: z.enum(ACADEMIC_BATCHES, { message: "Select your batch / academic year." }),
    enrolment: trimmed(60).min(1, "Enter your enrolment number."),

    firstName: trimmed(50).min(1, "Enter your first name."),
    middleName: trimmed(50).default(""),
    lastName: trimmed(50).default(""),
    phone: trimmed(16).regex(PHONE_RE, "Enter a valid contact number."),
    altPhone: trimmed(16).refine((v) => v === "" || PHONE_RE.test(v), "Enter a valid number or leave it empty.").default(""),
    email: trimmed(150).email("Enter a valid email address."),
    gender: z.enum(GENDERS, { message: "Select your gender." }),
    state: z.enum(INDIAN_STATES, { message: "Select your state / UT." }),
    city: trimmed(80).min(1, "Enter your city or district."),
    percentage: trimmed(6).regex(PERCENT_RE, "Enter a percentage like 78.5 or a grade like A+."),

    agreed: z.literal(true, { message: "Please agree to the terms & conditions." }),
  })
  .refine((v) => !!v.collegeId || v.college.length >= 2, {
    path: ["college"],
    message: "Enter your college or university name.",
  });

export type RegistrationInput = z.infer<typeof registrationSchema>;

/** Accepted college ID card formats -> file extension. Mirrors the client. */
export const ID_CARD_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["application/pdf", "pdf"],
]);
export const ID_CARD_MAX_BYTES = ID_CARD_MAX_MB * 1024 * 1024;

/** "First Middle Last" with empty parts dropped. */
export const fullNameOf = (i: Pick<RegistrationInput, "firstName" | "middleName" | "lastName">) =>
  [i.firstName, i.middleName, i.lastName].filter(Boolean).join(" ");

/** Body of POST /api/internship/verify: the Razorpay Checkout success response. */
export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

/** Admin edit form: student, college and programme details (looser than the public form: free-text batch). */
export const adminEditSchema = z.object({
  firstName: trimmed(50).min(1, "Enter the first name."),
  middleName: trimmed(50).default(""),
  lastName: trimmed(50).default(""),
  phone: trimmed(16).regex(PHONE_RE, "Enter a valid contact number."),
  altPhone: trimmed(16).refine((v) => v === "" || PHONE_RE.test(v), "Enter a valid alternate number or leave it empty.").default(""),
  email: trimmed(150).email("Enter a valid email address."),
  gender: z.enum(GENDERS, { message: "Select a gender." }),
  state: z.enum(INDIAN_STATES, { message: "Select a state / UT." }),
  city: trimmed(80).min(1, "Enter the city."),
  percentage: trimmed(6).regex(PERCENT_RE, "Enter a percentage like 78.5 or a grade like A+."),
  collegeName: trimmed(COLLEGE_NAME_MAX).min(2, "Enter the college name."),
  course: trimmed(80).min(1, "Enter the course."),
  batch: trimmed(30).min(1, "Enter the batch / year."),
  enrolmentNo: trimmed(60).min(1, "Enter the enrolment number."),
  trackId: z.enum(TRACKS.map((t) => t.id) as [string, ...string[]], { message: "Choose a track." }),
  mode: z.enum(MODES, { message: "Choose a mode." }),
});
export type AdminEditInput = z.infer<typeof adminEditSchema>;
