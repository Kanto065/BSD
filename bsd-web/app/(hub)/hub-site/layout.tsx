import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import "../../globals.css";
import { SITES } from "@/lib/site";
import BottomNav from "@/components/BottomNav";
import UtilityBar from "@/components/hub/UtilityBar";
import MegaMenu from "@/components/hub/MegaMenu";
import HubFab from "@/components/hub/HubFab";
import LegalBanner from "@/components/hub/LegalBanner";
import Footer from "@/components/hub/Footer";
import { LangProvider } from "@/components/hub/LangProvider";
import HubOffline from "@/components/hub/HubOffline";
import { getLang } from "@/lib/i18n-server";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", variable: "--font-montserrat" });

const site = SITES.hub;

export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  title: site.name,
  description: site.description,
  alternates: { canonical: "/" },
  // The hub is not public yet: keep it out of search results until launch.
  robots: { index: false, follow: false },
  icons: { icon: "/pwa-icon/192", apple: "/pwa-icon/192" },
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: site.themeColor };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${inter.variable} ${montserrat.variable}`}>
      <body className="flex min-h-[100dvh] flex-col bg-canvas-light font-sans text-slate-900 antialiased [-webkit-tap-highlight-color:transparent]">
        <LangProvider lang={lang}>
        <UtilityBar />
        <MegaMenu />
        <div className="flex-1">{children}</div>
        <Footer />
        <LegalBanner />
        <HubFab />
        <BottomNav site="hub" />
        <HubOffline />
        </LangProvider>
      </body>
    </html>
  );
}
