import type { Metadata } from "next";
import { MarketFrame, MarketMain } from "@/components/market/MarketFrame";
import ShieldInbox from "@/components/shield/ShieldInbox";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Messages | BayConnect Marketplace" };

export default function Page() {
  return (
    <MarketFrame>
      <MarketMain title="My Messages">
        <ShieldInbox apiBase={publicApiBase()} signInHref="/my-account" siteName="Marketplace" />
      </MarketMain>
    </MarketFrame>
  );
}
