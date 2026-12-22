import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import "../../globals.css";
import { SITES } from "@/lib/site";
import BottomNav from "@/components/BottomNav";
import UtilityBar from "@/components/hub/UtilityBar";
import HubFab from "@/components/hub/HubFab";
import { getWeather } from "@/lib/weather";
import LegalBanner from "@/components/hub/LegalBanner";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", variable: "--font-montserrat" });

const site = SITES.card;

export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  title: site.name,
  description: site.description,
  alternates: { canonical: "/" },
  robots: { index: false, follow: false },
  icons: { icon: "/pwa-icon/192", apple: "/pwa-icon/192" },
};

export const viewport: Viewport = { viewportFit: "cover" };

// The weather is fetched on the server and cached, so the layout is refreshed at most once a minute.
export const revalidate = 60;

export default async function Layout({ children }: { children: React.ReactNode }) {
  const weather = await getWeather();
  return (
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="flex min-h-[100dvh] flex-col bg-bc-shell font-sans text-slate-900 antialiased [-webkit-tap-highlight-color:transparent]">
        {/* The shared BayConnect strip: SOS and data saver on top, the statutory notices at the bottom. */}
        <UtilityBar lite weather={weather} />
        {children}
        <LegalBanner external />
        <HubFab origin={SITES.hub.origin} />
        <BottomNav site="card" />
      </body>
    </html>
  );
}
