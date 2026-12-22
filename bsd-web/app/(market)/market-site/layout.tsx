import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import "../../globals.css";
import { SITES } from "@/lib/site";
import BottomNav from "@/components/BottomNav";
import UtilityBar from "@/components/hub/UtilityBar";
import LegalBanner from "@/components/hub/LegalBanner";
import Footer from "@/components/hub/Footer";
import HubFab from "@/components/hub/HubFab";
import MegaMenu from "@/components/hub/MegaMenu";
import OfflineBanner from "@/components/OfflineBanner";
import { hiddenModuleLinks } from "@/lib/sections";
import { getSiteConfig } from "@/lib/site-config";
import { getWeather } from "@/lib/weather";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", variable: "--font-montserrat" });

const site = SITES.market;

export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  title: site.name,
  description: site.description,
  alternates: { canonical: "/" },
  robots: { index: false, follow: false },
  icons: { icon: "/pwa-icon/192", apple: "/pwa-icon/192" },
};

export const viewport: Viewport = { viewportFit: "cover" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [weather, config] = await Promise.all([getWeather(), getSiteConfig()]);
  const hidden = hiddenModuleLinks(config);
  return (
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="flex min-h-[100dvh] flex-col bg-bc-shell font-sans text-slate-900 antialiased [-webkit-tap-highlight-color:transparent]">
        {/* The shared BayConnect header and footer. The Marketplace has no dark theme or Bangla text, so the bar is the lite one. */}
        <UtilityBar weather={weather} lite />
        <MegaMenu hidden={hidden} origin={SITES.hub.origin} />
        <OfflineBanner text="You are offline. Displaying cached listings." sw="/market-sw.js" />
        {children}
        <Footer hidden={hidden} origin={SITES.hub.origin} />
        <LegalBanner external />
        <HubFab origin={SITES.hub.origin} />
        <BottomNav site="market" />
      </body>
    </html>
  );
}
