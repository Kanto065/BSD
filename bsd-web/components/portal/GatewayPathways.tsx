
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { tile } from "@/components/care/ui";
import { HELP_CARDS, type Persona } from "@/lib/portal";
import { savePersona } from "@/lib/portal-api";
import { useMember } from "./useMember";

const pathways: { persona: Persona; href: string; label: string }[] = [
  { persona: "STUDENT", ...HELP_CARDS[0] },
  { persona: "NEWCOMER", ...HELP_CARDS[1] },
  { persona: "FAMILY", ...HELP_CARDS[2], href: "/portal/newcomers#support" },
];

export default function GatewayPathways({ apiBase }: { apiBase: string }) {
  const { view } = useMember(apiBase);
  const router = useRouter();
  const saving = useRef(false);
  const [error, setError] = useState(false);

  return (
    <>
      <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {pathways.map(({ persona, href, label }) => (
          <li key={persona}>
            <Link href={href} className={`${tile} h-full hover:border-top-bar`}
              onNavigate={async (event) => {
                if (view === "out") return;
                event.preventDefault();
                if (saving.current) return;
                saving.current = true;
                setError(false);
                try {
                  await savePersona(apiBase, persona);
                  router.push(href);
                } catch {
                  saving.current = false;
                  setError(true);
                }
              }}>
              <span className="min-w-0 font-semibold text-navy-shell">{label}</span>
              <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">Could not save your choice. Please try again.</p>}
    </>
  );
}
