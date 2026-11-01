import PolicyPage from "@/components/hub/PolicyPage";
import { GOVERNANCE_HUB } from "@/lib/legal";

export const metadata = { title: "governance | BayConnect" };

export default function Page() {
  return <PolicyPage hub={GOVERNANCE_HUB} />;
}
