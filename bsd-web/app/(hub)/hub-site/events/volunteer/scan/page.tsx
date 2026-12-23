import type { Metadata } from "next";
import { SubPage } from "@/components/hub/ui";
import VolunteerScan from "@/components/events/VolunteerScan";
import { publicApiBase } from "@/lib/api";
import { VOLUNTEER } from "@/lib/events";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${VOLUNTEER.buttons.scan} | BayConnect Events` };

export default function Page() {
  return (
    <SubPage back="Event Volunteers" backHref="/events/volunteer" title={VOLUNTEER.buttons.scan} lead="Point your camera at the QR on the organiser's screen to log your hours.">
      <VolunteerScan apiBase={publicApiBase()} />
    </SubPage>
  );
}
