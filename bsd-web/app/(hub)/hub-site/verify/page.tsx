import { SubPage } from "@/components/hub/ui";
import VerifyForm from "@/components/impact/VerifyForm";

export const metadata = { title: "Verify a Certificate | BayConnect" };

export default function Page() {
  return (
    <SubPage back="Impact & Volunteer Hub" backHref="/volunteer" title="Verify BayConnect Reference or Volunteer Certificate" lead="Employers, universities, and housing agents can verify credentials instantly.">
      <VerifyForm />
    </SubPage>
  );
}
