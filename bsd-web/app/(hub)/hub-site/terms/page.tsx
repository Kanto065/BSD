import PolicyPage from "@/components/hub/PolicyPage";
import { TERMS_HUB } from "@/lib/legal";

export const metadata = { title: "terms | BayConnect" };

export default function Page() {
  return <PolicyPage hub={TERMS_HUB} />;
}
