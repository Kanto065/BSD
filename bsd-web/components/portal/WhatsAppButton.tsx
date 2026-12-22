"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { getRef } from "@/lib/portal-api";
import { whatsappUrl } from "@/lib/portal";
import { btn } from "./useMember";

// Opens WhatsApp with the client's sentence and a reference made by the server for this member and topic.
export default function WhatsAppButton({ apiBase, topic, label, regarding }: { apiBase: string; topic: string; label: string; regarding: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        className={`${btn} border border-green-700 bg-white text-green-900 hover:bg-green-50`}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const r = await getRef(apiBase, topic, regarding);
            window.open(whatsappUrl(r.text), "_blank", "noopener");
          } catch {
            setError("Sign in and join BayConnect to message us on WhatsApp.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <MessageCircle className="mr-2 size-5" aria-hidden="true" />{label}
      </button>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
