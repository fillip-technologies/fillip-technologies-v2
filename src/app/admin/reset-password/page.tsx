import { redirect } from "next/navigation";
import AuthShell from "@/components/admin/AuthShell";
import { getResetSession } from "@/server/auth/reset";
import { getSession } from "@/server/auth/session";
import ResetPasswordForm from "./ResetPasswordForm";

export const metadata = { title: "Set New Password | Admin" };

export default async function ResetPasswordPage() {
  if (await getSession()) redirect("/admin");

  const resetSession = await getResetSession();
  if (!resetSession) {
    redirect("/admin/forgot-password?error=session-expired");
  }

  return (
    <AuthShell
      title="Set a new password"
      description="Your OTP is verified. Enter and confirm your new admin password below."
    >
      <ResetPasswordForm email={resetSession.email} />
    </AuthShell>
  );
}
