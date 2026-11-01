import type { Metadata } from "next";
import EmployerManage from "@/components/jobs/EmployerManage";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage Applicants | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy-shell">Manage Applicants</h1>
      <div className="mt-6"><EmployerManage apiBase={publicApiBase()} /></div>
    </main>
  );
}
