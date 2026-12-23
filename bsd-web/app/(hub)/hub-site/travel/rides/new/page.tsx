import { publicApiBase } from "@/lib/api";
import { SubPage } from "@/components/hub/ui";
import { readTrip } from "@/lib/travel";
import { PostRide } from "@/components/travel/RideForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Post a Ride | BayConnect Travel" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const trip = readTrip(await searchParams);
  return (
    <SubPage back="Fuel-Cap Ride Share" backHref="/travel/rides" title="Post a Fuel-Cap Ride" lead="Share the journey and the fuel cost. Nothing more.">
      <PostRide apiBase={publicApiBase()} trip={trip} />
    </SubPage>
  );
}
