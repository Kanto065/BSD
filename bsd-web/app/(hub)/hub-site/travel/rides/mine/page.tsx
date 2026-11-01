import { publicApiBase } from "@/lib/api";
import { SubPage } from "@/components/hub/ui";
import { MyRides } from "@/components/travel/RideForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Rides | BayConnect Travel" };

export default function Page() {
  return (
    <SubPage back="Fuel-Cap Ride Share" backHref="/travel/rides" title="My Rides">
      <MyRides apiBase={publicApiBase()} />
    </SubPage>
  );
}
