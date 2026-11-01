import { VolunteerJobs } from "@/components/care/CareExtras";
import { CarePage } from "@/components/care/ui";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata = { title: "Delivery Jobs | BayConnect Care" };

export default function Page() {
  return (
    <CarePage title="Discreet Delivery Jobs" lead="For verified BayConnect volunteers. You see a ticket number, the package and the area, never a name or an address.">
      <VolunteerJobs apiBase={publicApiBase()} />
    </CarePage>
  );
}
