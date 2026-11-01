import PolicyPage from "@/components/hub/PolicyPage";
import { LEGAL_HUB } from "@/lib/legal";

export const metadata = { title: "legal | BayConnect" };

export default function Page() {
  return <PolicyPage hub={LEGAL_HUB} statutory />;
}
