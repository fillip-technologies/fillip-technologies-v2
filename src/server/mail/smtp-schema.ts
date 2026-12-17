import { z } from "zod";
import { LOCAL_SMTP_HOSTS, SMTP_SECURITY } from "./smtp-types";

const optionalEmail = (msg: string) =>
  z.string().trim().max(254).refine((v) => v === "" || z.email().safeParse(v).success, msg);

/**
 * Admin SMTP settings form. `password` may be blank when a password is
 * already saved: blank means "keep the saved one".
 */
export const smtpSettingsSchema = z.object({
  host: z
    .string()
    .trim()
    .min(1, "Enter the SMTP host.")
    .max(253)
    .regex(/^[a-z0-9.-]+$/i, "Enter a host name like smtp.gmail.com."),
  port: z.coerce.number().int("Enter a whole number.").min(1).max(65535, "Port must be 1–65535."),
  security: z.enum(SMTP_SECURITY, { message: "Choose a security type." }),
  username: z.string().trim().min(1, "Enter the SMTP username.").max(254),
  password: z.string().max(500).default(""),
  fromName: z.string().trim().max(100).default(""),
  fromEmail: optionalEmail("Enter a valid From email, or leave it empty."),
  replyTo: optionalEmail("Enter a valid Reply-To email, or leave it empty."),
  notifyEmail: optionalEmail("Enter a valid email, or leave it empty.").default(""),
  sendDelaySeconds: z.coerce.number().min(0, "Can't be negative.").max(60, "At most 60 seconds."),
  dailyLimit: z.coerce.number().int("Enter a whole number.").min(0, "Can't be negative.").max(100000),
}).refine((v) => v.security !== "none" || (LOCAL_SMTP_HOSTS as readonly string[]).includes(v.host.toLowerCase()), {
  path: ["security"],
  message: "“None” is only allowed for a test server on this machine (localhost). Use STARTTLS or SSL/TLS for a real server.",
});

export type SmtpSettingsFormInput = z.input<typeof smtpSettingsSchema>;
export type SmtpSettingsParsed = z.output<typeof smtpSettingsSchema>;
