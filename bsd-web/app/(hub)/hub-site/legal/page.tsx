import ComingSoon from "@/components/hub/ComingSoon";

export default function Page() {
  return (
    <ComingSoon path="/legal">
      {/* CLIENT-REVIEW: the SOS wording below is ours. The top bar SOS link points here. */}
      <section id="sos" aria-labelledby="sos-title" className="mt-10 max-w-[60ch] scroll-mt-24 rounded-2xl border border-red-200 bg-white p-5">
        <h2 id="sos-title" className="font-heading text-xl font-bold text-navy-shell">In an emergency</h2>
        <p className="mt-2 text-slate-700">
          If you or someone else is in danger, call{" "}
          <a href="tel:999" className="inline-flex min-h-12 items-center font-bold text-top-bar underline">999</a> now. More help and support links
          will be listed here.
        </p>
      </section>
    </ComingSoon>
  );
}
