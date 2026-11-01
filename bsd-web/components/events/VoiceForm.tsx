"use client";

import { useState } from "react";
import HubGate from "@/components/hub/HubGate";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";

export default function VoiceForm({ apiBase }: { apiBase: string }) {
  return <HubGate apiBase={apiBase} title="Sign in to share your story">{() => <Form apiBase={apiBase} />}</HubGate>;
}

function Form({ apiBase }: { apiBase: string }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiCall(apiBase, "events/voices", { body: { message: text } });
      setText("");
      setMsg("Thank you. A moderator will read it before it appears.");
    } catch (err) {
      setMsg(err instanceof ApiError ? `${err.message} ${Object.values(err.fieldErrors).join(" ")}` : "Could not send.");
    }
  }
  return (
    <form onSubmit={send} className="rounded-2xl border border-slate-200 bg-white p-4">
      <label className="block text-sm font-semibold text-slate-900">Share your arrival story (20 to 400 characters)
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={400} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900" />
      </label>
      <button type="submit" className="press mt-3 min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white hover:bg-navy-shell">Send</button>
      {msg && <p role="status" className="mt-2 text-sm text-slate-900">{msg}</p>}
    </form>
  );
}
