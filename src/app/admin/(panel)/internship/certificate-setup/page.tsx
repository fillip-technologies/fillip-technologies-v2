import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/server/auth/session";
import { getCertificateSettings } from "@/server/internship/certificate-settings";
import CertificateSetupForm from "./CertificateSetupForm";

export const metadata = { title: "Certificate setup — Admin" };
export const dynamic = "force-dynamic";

export default async function CertificateSetupPage() {
  if (!(await getSession())) redirect("/admin/login");
  const settings = await getCertificateSettings();
  return (
    <section className="mx-auto max-w-3xl">
      <Link href="/admin/internship" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-heading">
        <ArrowLeft size={14} /> Registrations
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-heading">Certificate setup</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        Text, colour and signatures used on every generated certificate. Changes apply to the next certificate you generate.
      </p>
      <CertificateSetupForm initial={settings} />
    </section>
  );
}
