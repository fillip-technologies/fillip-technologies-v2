import { redirect } from "next/navigation";
import AuthShell from "@/components/admin/AuthShell";
import { getSession } from "@/server/auth/session";
import LoginForm from "./LoginForm";

export const metadata = { title: "Admin Login" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  // Already signed in? Skip the login form.
  if (await getSession()) redirect("/admin");

  const params = await searchParams;
  const resetSuccess = params.reset === "success";

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to manage leads, content and job applications."
    >
      {resetSuccess ? (
        <p
          className="mb-5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
          role="status"
        >
          Your password has been updated. Sign in with your new password.
        </p>
      ) : null}
      <LoginForm />
    </AuthShell>
  );
}
