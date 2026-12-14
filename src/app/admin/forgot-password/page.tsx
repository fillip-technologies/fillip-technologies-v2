import { redirect } from "next/navigation";
import AuthShell from "@/components/admin/AuthShell";
import { getActiveOtpStatus } from "@/server/auth/reset";
import { getSession } from "@/server/auth/session";
import ForgotPasswordForm from "./ForgotPasswordForm";

export const metadata = { title: "Forgot Password | Admin" };
export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSession()) redirect("/admin");

  const params = await searchParams;
  const sessionExpired = params.error === "session-expired";
  const otpStatus = await getActiveOtpStatus();

  return (
    <AuthShell
      title="Forgot password"
      description={
        otpStatus.maskedRecipient
          ? `Enter the 6-digit OTP sent to ${otpStatus.maskedRecipient} to reset your password.`
          : "Enter the 6-digit verification OTP sent to your configured recovery inbox."
      }
    >
      <ForgotPasswordForm
        initialHasActiveOtp={otpStatus.hasActiveOtp}
        initialResendAvailableAt={otpStatus.resendAvailableAt}
        maskedRecipient={otpStatus.maskedRecipient}
        initialConfigError={otpStatus.configError}
        sessionExpired={sessionExpired}
      />
    </AuthShell>
  );
}
