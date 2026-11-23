import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/server/auth/session";
import { countColleges, listCollegesAdmin } from "@/server/internship/college-admin";
import CollegesManager from "./CollegesManager";

export const metadata = { title: "Colleges — Admin" };
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CollegesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (!(await getSession())) redirect("/admin/login");

  const sp = await searchParams;
  const tab = one(sp.tab) === "approved" ? "approved" : "pending";
  const q = one(sp.q);
  const page = Math.max(parseInt(one(sp.page), 10) || 1, 1);

  const [list, counts] = await Promise.all([listCollegesAdmin({ status: tab, q, page }), countColleges()]);

  return (
    <section className="mx-auto max-w-5xl">
      <Link href="/admin/internship" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-heading">
        <ArrowLeft size={14} /> Registrations
      </Link>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-heading">Colleges</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Approved colleges appear in the registration dropdown. Names students type in themselves wait here for review.
        </p>
      </div>
      <CollegesManager tab={tab} q={q} page={list.page} pageSize={list.pageSize} total={list.total} rows={list.rows} counts={counts} />
    </section>
  );
}
