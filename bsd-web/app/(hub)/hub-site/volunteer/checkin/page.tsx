import { publicApiBase } from "@/lib/api";
import { SubPage } from "@/components/hub/ui";
import Checkin from "@/components/impact/Checkin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check In | BayConnect" };

export default function Page() {
  return (
    <SubPage back="Impact & Volunteer Hub" backHref="/volunteer" title="Check In">
      <Checkin apiBase={publicApiBase()} />
    </SubPage>
  );
}
