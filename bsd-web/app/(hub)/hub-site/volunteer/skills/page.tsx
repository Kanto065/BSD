import { publicApiBase } from "@/lib/api";
import { SubPage } from "@/components/hub/ui";
import Skills from "@/components/impact/Skills";

export const dynamic = "force-dynamic";
export const metadata = { title: "Time Bank and Skill Exchange | BayConnect" };

export default function Page() {
  return (
    <SubPage back="Impact & Volunteer Hub" backHref="/volunteer" title="Time Bank and Skill Exchange">
      <Skills apiBase={publicApiBase()} />
    </SubPage>
  );
}
