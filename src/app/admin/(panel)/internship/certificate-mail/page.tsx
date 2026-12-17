import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/server/auth/session";
import { listBatchStudents, listCertificateBatches } from "@/server/internship/queries";
import { getMailer } from "@/server/mail/transport";
import CertificateMailer, { type BatchStudent } from "./CertificateMailer";

export const metadata = { title: "Certificate mail — Admin" };
export const dynamic = "force-dynamic";

export default async function CertificateMailPage({ searchParams }: { searchParams: Promise<{ batch?: string }> }) {
  if (!(await getSession())) redirect("/admin/login");

  const { batch: requested = "" } = await searchParams;
  const [{ batches, unnamed }, mailer] = await Promise.all([listCertificateBatches(), getMailer("internship")]);
  const batch = batches.some((b) => b.name === requested) ? requested : "";
  const students: BatchStudent[] = batch
    ? (await listBatchStudents(batch)).map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        registrationNo: r.registrationNo,
        domain: r.domain,
        certificateId: r.certificateId,
        certificateSentAt: r.certificateSentAt,
      }))
    : [];

  return (
    <section className="mx-auto max-w-5xl">
      <Link href="/admin/internship" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-heading">
        <ArrowLeft size={14} /> Registrations
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-heading">Certificate mail</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        Email each student of a batch their certificate of completion as a PDF. Students need a certificate ID first (set
        it on their registration). Layout and text come from{" "}
        <Link href="/admin/internship/certificate-setup" className="text-primary hover:underline">
          Certificate setup
        </Link>
        .
      </p>

      <CertificateMailer
        key={batch}
        batches={batches}
        unnamed={unnamed}
        batch={batch}
        students={students}
        sender={
          mailer
            ? { from: mailer.from, ownAccount: mailer.profile === "internship", delaySeconds: mailer.sendDelaySeconds }
            : null
        }
      />
    </section>
  );
}
