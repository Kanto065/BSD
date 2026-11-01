import { publicApiBase } from "@/lib/api";
import { SubPage } from "@/components/hub/ui";
import LetterView from "@/components/impact/LetterView";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Reference | BayConnect" };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <SubPage back="Volunteer Dashboard" backHref="/volunteer/dashboard" title="My Reference">
      <LetterView apiBase={publicApiBase()} code={code.toUpperCase()} />
    </SubPage>
  );
}
