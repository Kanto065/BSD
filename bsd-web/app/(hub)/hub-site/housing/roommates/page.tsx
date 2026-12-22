import type { Metadata } from "next";
import Roommates from "@/components/housing/Roommates";
import { SubPage } from "@/components/hub/ui";
import { publicApiBase } from "@/lib/api";
import { ROOMMATES, TRAITS, type Trait } from "@/lib/housing-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Find Compatible Roommates | BayConnect Housing" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { trait } = await searchParams;
  return (
    <SubPage back="Housing & Sublet Shield" backHref="/housing" title={ROOMMATES.title} lead={ROOMMATES.tagline} wide>
      <Roommates apiBase={publicApiBase()} initialTrait={typeof trait === "string" && trait in TRAITS ? (trait as Trait) : undefined} />
    </SubPage>
  );
}
