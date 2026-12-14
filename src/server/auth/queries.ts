import { cache } from "react";
import { dbConnect } from "@/lib/db";
import { AdminUserModel } from "@/server/db/models";

export type AdminUser = {
  id: string;
  email: string;
  password_hash: string;
  name: string | null;
  // Incremented on every password change; sessions carry the version they were
  // issued at, so old sessions stop matching once it moves.
  session_version: number;
  created_at: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toAdmin(doc: any): AdminUser {
  return {
    id: String(doc._id),
    email: doc.email,
    password_hash: doc.password_hash,
    name: doc.name ?? null,
    session_version: doc.session_version ?? 0,
    created_at: new Date(doc.created_at).toISOString(),
  };
}

export async function getAdminByEmail(email: string): Promise<AdminUser | null> {
  await dbConnect();
  const doc = await AdminUserModel.findOne({ email: email.toLowerCase() }).lean();
  return doc ? toAdmin(doc) : null;
}

// Deduplicate DB lookups within a single request: if getSession() is called
// from multiple server components or actions during one render, only one
// AdminUserModel.findById query fires.
export const getAdminById = cache(async (id: string): Promise<AdminUser | null> => {
  await dbConnect();
  // Guard against malformed ids so a bad cookie can't throw a cast error.
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const doc = await AdminUserModel.findById(id).lean();
  return doc ? toAdmin(doc) : null;
});

export async function createAdmin(
  email: string,
  passwordHash: string,
  name?: string
): Promise<AdminUser> {
  await dbConnect();
  // Bump session_version so setting/changing the password invalidates any
  // sessions that were issued against the previous credentials.
  const doc = await AdminUserModel.findOneAndUpdate(
    { email: email.toLowerCase() },
    { $set: { password_hash: passwordHash }, $inc: { session_version: 1 }, $setOnInsert: { name: name ?? null } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();
  return toAdmin(doc);
}

export async function updateAdminPassword(
  email: string,
  passwordHash: string
): Promise<AdminUser | null> {
  await dbConnect();
  // Bump session_version so resetting the password invalidates all existing
  // sessions and any reset token issued against the previous credentials.
  const doc = await AdminUserModel.findOneAndUpdate(
    { email: email.toLowerCase() },
    { $set: { password_hash: passwordHash }, $inc: { session_version: 1 } },
    { new: true }
  ).lean();
  return doc ? toAdmin(doc) : null;
}

/**
 * Resolve which admin account a password reset applies to when no email input
 * is collected on the forgot-password screen:
 * 1) Explicit `ADMIN_EMAIL` env var if configured.
 * 2) Admin whose email matches `SEND_MAIL`.
 * 3) The sole admin record if only one admin user exists.
 */
export async function resolveResetTargetAdmin(recipientEmail: string): Promise<AdminUser> {
  await dbConnect();

  const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (configuredAdminEmail) {
    const admin = await getAdminByEmail(configuredAdminEmail);
    if (!admin) {
      throw new Error(`No admin account found for ADMIN_EMAIL (${configuredAdminEmail}).`);
    }
    return admin;
  }

  const matchingRecipient = await getAdminByEmail(recipientEmail);
  if (matchingRecipient) {
    return matchingRecipient;
  }

  const docs = await AdminUserModel.find({}).limit(2).lean();
  if (docs.length === 0) {
    throw new Error("No admin account exists in the database.");
  }
  if (docs.length > 1) {
    throw new Error(
      "Multiple admin accounts exist. Set ADMIN_EMAIL in .env / .env.local to specify which account to reset."
    );
  }
  return toAdmin(docs[0]);
}
