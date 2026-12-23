import Link from "next/link";
import { btnOutline, btnPrimary } from "@/components/hub/ui";
import { VOLUNTEER } from "@/lib/events";

/** The four actions of Section 7. On the volunteer page itself, Browse and the badge jump to their part of the page. */
export default function VolunteerButtons({ onPage = false }: { onPage?: boolean }) {
  const { buttons: b } = VOLUNTEER;
  const base = onPage ? "" : "/events/volunteer";
  return (
    <div className={`flex flex-wrap gap-3 ${onPage ? "mb-6" : ""}`}>
      <Link href="/events/manage" className={btnPrimary}>{b.request}</Link>
      <Link href={`${base}#roles`} className={btnOutline}>{b.browse}</Link>
      <Link href="/events/volunteer/scan" className={btnOutline}>{b.scan}</Link>
      <Link href={`${base}#mine`} className={btnOutline}>{b.badge}</Link>
    </div>
  );
}
