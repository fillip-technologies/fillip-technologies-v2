import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { COMPANY } from "@/data/pricing";
import { getSession } from "@/server/auth/session";
import { getSmtpStatus } from "@/server/mail/smtp-settings";
import SmtpSettingsForm from "@/components/admin/SmtpSettingsForm";

export const metadata = { title: "Internship mail settings — Admin" };
export const dynamic = "force-dynamic";

export default async function InternshipMailSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const status = await getSmtpStatus("internship", COMPANY.name);

  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin/internship" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-heading">
        <ArrowLeft size={14} /> Registrations
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-heading">Internship mail settings</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        A separate mail account for everything internship: payment receipts, batch allotment and rejection emails, the
        new-registration notification, and certificate mail. If it isn’t set up, these use the{" "}
        <Link href="/admin/settings/smtp" className="text-primary hover:underline">
          General SMTP settings
        </Link>
        .
      </p>
      <SmtpSettingsForm status={status} defaultFromName={COMPANY.name} companyInbox={COMPANY.email || ""} adminEmail={session.email} />
    </section>
  );
}
