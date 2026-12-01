import { publicApiBase } from "@/lib/api";
import { getLang } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import { DASH, tabFrom } from "@/lib/my-bayconnect";
import MyDashboard from "@/components/hub/MyDashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "My BayConnect | BayConnect" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const [lang, sp] = await Promise.all([getLang(), searchParams]);
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell dark:text-white">{t(DASH, lang).title}</h1>
      <div className="mt-6">
        <MyDashboard apiBase={publicApiBase()} initialTab={tabFrom(sp.tab)} />
      </div>
    </main>
  );
}
