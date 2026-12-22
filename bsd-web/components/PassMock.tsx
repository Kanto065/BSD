import { QrCode } from "lucide-react";

/** Picture of the pass for people who have not signed in. Decorative: the real card is PassCard on the Pass site. */
export default function PassMock({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`w-full max-w-sm rounded-3xl bg-gradient-to-br from-teal-600 to-teal-900 p-5 text-white shadow-xl ring-1 ring-white/20 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold leading-snug">BAYCONNECT DIGITAL PRIVILEGE PASS</span>
        <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-900">SAMPLE</span>
      </div>
      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <span className="block font-heading text-xl font-bold">Your name</span>
          <span className="mt-1 block font-mono text-sm text-teal-50">BC-2026-000000</span>
          <span className="mt-1 block text-sm text-teal-50">Status: MEMBER</span>
        </div>
        <span className="rounded-xl bg-white p-2 text-slate-900"><QrCode className="h-16 w-16" strokeWidth={1.5} /></span>
      </div>
    </div>
  );
}
