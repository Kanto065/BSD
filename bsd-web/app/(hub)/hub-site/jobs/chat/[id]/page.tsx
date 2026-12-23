import type { Metadata } from "next";
import { SubPage } from "@/components/hub/ui";
import JobChat from "@/components/jobs/JobChat";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shift chat | BayConnect Jobs" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <SubPage back="Emergency Shift Cover" backHref="/jobs/cover" title="Shift chat" lead="Messages stay inside BayConnect. Your phone number is not shared.">
      <JobChat apiBase={publicApiBase()} id={(await params).id} />
    </SubPage>
  );
}
