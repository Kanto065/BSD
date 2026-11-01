"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { field, label } from "@/components/hub/ui";

export default function VerifyForm() {
  const [code, setCode] = useState("");
  const router = useRouter();
  const ok = /^BC-VOL-\d{4}-\d{4}$/i.test(code.trim());
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ok) router.push(`/verify/${code.trim().toUpperCase()}`); }} className="max-w-md">
      <label className={label} htmlFor="v-c">Enter Reference ID</label>
      <input id="v-c" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g., BC-VOL-2026-8842" className={field} autoComplete="off" aria-describedby="v-h" />
      <p id="v-h" className="mt-1 text-sm text-slate-700">Format BC-VOL-YYYY-NNNN.</p>
      <button type="submit" disabled={!ok} className="press mt-3 min-h-12 rounded-full bg-top-bar px-6 font-semibold text-white disabled:opacity-60">🔍 Verify Credential Now</button>
    </form>
  );
}
