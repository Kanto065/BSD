import { publicApiBase } from "@/lib/api";
import StatusChecker from "@/components/care/StatusChecker";
import { CarePage } from "@/components/care/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check Hadiya Status | BayConnect Care" };

export default function Page() {
  return (
    <CarePage title="Check Hadiya Status" lead="Enter the reference and token you were given when you sent your request. We show only where it is, never any personal detail.">
      <StatusChecker apiBase={publicApiBase()} />
    </CarePage>
  );
}
