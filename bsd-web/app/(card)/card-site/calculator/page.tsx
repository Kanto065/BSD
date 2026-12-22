import type { Metadata } from "next";
import Calculator from "@/components/card/Calculator";
import { CardFrame, CardMain } from "@/components/card/CardFrame";
import { SAVINGS } from "@/lib/pass-doc";
import { SITE_NAV } from "@/lib/pass-site-labels";

export const metadata: Metadata = { title: `${SITE_NAV.calculator} | BSD Privilege Pass` };

export default function Page() {
  return (
    <CardFrame>
      <CardMain title={SAVINGS.title} intro={SAVINGS.tagline}>
        <Calculator />
      </CardMain>
    </CardFrame>
  );
}
