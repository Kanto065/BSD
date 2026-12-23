import type { Metadata } from "next";
import { apiGet, publicApiBase } from "@/lib/api";
import { A, SubPage, btnOutline, card } from "@/components/hub/ui";
import RideBoard from "@/components/travel/RideBoard";
import { COPY, FALLBACK_SETTINGS, readRideFilters, readTrip, type TravelSettings } from "@/lib/travel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fuel-Cap Ride Share | BayConnect Travel" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const trip = readTrip(sp);
  const s = await apiGet<TravelSettings>("/travel/settings");
  const destinations = s.ok ? s.data.destinations : FALLBACK_SETTINGS.destinations;
  return (
    <SubPage back="Travel & Mobility Guide" backHref="/travel" title={`${COPY.rideTitle}`} lead={COPY.rideTag} wide>
      <div className="mb-5 flex flex-wrap gap-3">
        <A href="/travel/rides/new" className="press inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 font-semibold text-white">Post a ride</A>
        <A href="/travel/rides/mine" className={btnOutline}>My rides</A>
      </div>
      <p className={`${card} mb-5 text-slate-800`}>
        Rides are non-commercial cost sharing for fuel and tolls only. The system sets a maximum price per seat and nobody can ask for more. {COPY.noParcel} Ride sharing is not covered by BayConnect insurance.
      </p>
      <RideBoard apiBase={publicApiBase()} destinations={destinations} trip={trip} initial={readRideFilters(sp)} />
    </SubPage>
  );
}
