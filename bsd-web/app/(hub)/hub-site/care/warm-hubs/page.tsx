import { apiGet } from "@/lib/api";
import type { WarmHub } from "@/lib/care";
import { SOS } from "@/lib/hub";
import HubFinder from "@/components/care/HubFinder";
import { CarePage } from "@/components/care/ui";

export const revalidate = 60;
export const metadata = { title: "Warm Hubs & Drop-in Spaces | BayConnect Care" };

const FALLBACK: WarmHub[] = SOS.hubs.map((h) => ({ name: h.name, location: h.where, district: /\((SA\d+)\)/.exec(h.where)?.[1] ?? "", services: h.services }));

export default async function Page() {
  const r = await apiGet<{ hubs: WarmHub[] }>("/care/warm-hubs", { revalidate: 60 });
  const hubs = r.ok && r.data.hubs.length > 0 ? r.data.hubs : FALLBACK;
  return (
    <CarePage title="Warm Hubs & Drop-in Spaces" lead="Local warm spaces, hot drinks and friendly advice across Swansea. Please check opening times with the hub before you travel.">
      <HubFinder hubs={hubs} />
      <a href={SOS.mapHref} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 items-center font-semibold text-top-bar underline underline-offset-2">{SOS.mapLabel}</a>
    </CarePage>
  );
}
