import { publicApiBase } from "@/lib/api";
import { SubPage } from "@/components/hub/ui";
import Dashboard from "@/components/impact/Dashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Volunteer Dashboard | BayConnect" };

export default function Page() {
  return (
    <SubPage back="Impact & Volunteer Hub" backHref="/volunteer" title="Volunteer Dashboard">
      <Dashboard apiBase={publicApiBase()} />
    </SubPage>
  );
}
