import Link from "next/link";
import { redirect } from "next/navigation";
import { COMPANY } from "@/data/pricing";
import { getSession } from "@/server/auth/session";
import { getSmtpStatus } from "@/server/mail/smtp-settings";
import SmtpSettingsForm from "@/components/admin/SmtpSettingsForm";

export const metadata = { title: "SMTP settings — Admin" };

// Never cache: authenticated settings surface.
export const dynamic = "force-dynamic";

export default async function SmtpSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const status = await getSmtpStatus("general", COMPANY.name);

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight text-heading">SMTP settings</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        The mail server for the site’s emails: lead and quote notifications, admin mail and password resets. Internship
        emails can use their own account, set up under{" "}
        <Link href="/admin/internship/mail-settings" className="text-primary hover:underline">
          Internships → Mail settings
        </Link>
        ; until then they use this one.
      </p>
      <SmtpSettingsForm status={status} defaultFromName={COMPANY.name} companyInbox={COMPANY.email || ""} adminEmail={session.email} />
    </section>
  );
}
