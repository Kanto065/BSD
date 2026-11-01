import type { Metadata } from "next";
import { apiGet, publicApiBase } from "@/lib/api";
import { A, Block, Faq, Hero, Ribbon, Swipe, btnGhostDark, btnLight, btnOutline, card } from "@/components/hub/ui";
import OppFeed from "@/components/impact/OppFeed";
import VerifyForm from "@/components/impact/VerifyForm";
import { COPY, ECOSYSTEM, FAQ, PATHWAYS, STEPS, TIER_TEXT, WAYS, type Board, type Gratitude, type Metrics } from "@/lib/impact";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Impact & Volunteer Hub | BayConnect", description: COPY.sub };

export default async function Page() {
  const [m, b, g] = await Promise.all([
    apiGet<Metrics>("/impact/metrics"), apiGet<Board>("/impact/leaderboard"), apiGet<{ items: Gratitude[] }>("/impact/gratitude"),
  ]);
  const apiBase = publicApiBase();
  const n = (x: number) => x.toLocaleString("en-GB");
  const cards = m.ok
    ? [
        [`⏱️ ${n(m.data.hours)}`, "Hours Logged across SA1–SA34"], [`🎁 ${n(m.data.carePacks)}`, "Care Packs Delivered"], [`🏢 ${n(m.data.businesses)}`, "Local Businesses Mapped & Verified"],
        [`📜 ${n(m.data.references)}`, "Official UK References Issued"], [`🎓 ${n(m.data.students)}`, "Student Members"], [`🤝 ${n(m.data.activeVolunteers)}`, "Active Field Volunteers"],
      ]
    : [];

  return (
    <main>
      <Hero pill={COPY.pill} h1={COPY.h1} sub={COPY.sub}>
        <p className="mt-3 font-semibold text-teal-200">{COPY.tagline}</p>
        <p className="mt-2 max-w-[62ch] text-sm text-slate-200">{COPY.ecosystem}</p>
        <Ribbon items={COPY.trust} />
        <div className="mt-6 flex flex-wrap gap-3">
          <A href="/volunteer/dashboard" className={btnLight}>🤝 Join as a Volunteer</A>
          <A href="/care" className={btnGhostDark}>🎁 Support a Care Request</A>
          <A href="/verify" className={btnGhostDark}>🔍 Verify Certificate ID</A>
        </div>
        <p className="mt-4 text-sm text-slate-200">Already a Volunteer? <A href="/volunteer/dashboard" className="font-semibold text-white underline">Open Dashboard</A></p>
      </Hero>

      <Block id="pathways" title="How would you like to make an impact?" sub="Choose the volunteering pathway that matches your interests and availability.">
        <Swipe>
          {PATHWAYS.map((p) => (
            <li key={p.title} className="w-64 shrink-0 snap-start sm:w-auto">
              <A href={"href" in p ? p.href : "#tasks"} className={`${card} card-lift flex h-full min-h-12 flex-col`}>
                <span className="font-heading font-bold text-navy-shell">{p.icon} {p.title}</span>
                <span className="mt-1 text-sm text-slate-700">{p.text}</span>
              </A>
            </li>
          ))}
        </Swipe>
      </Block>

      <Block id="metrics" title="Live Social Impact Metrics" sub="Real-time transparent metrics powered by volunteer time-bank logs." tint>
        {cards.length === 0 ? <p className="text-slate-700">Numbers are not available right now.</p> : (
          <ul role="list" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {cards.map(([big, small]) => <li key={small} className={card}><p className="font-heading text-2xl font-bold text-navy-shell">{big}</p><p className="text-sm text-slate-700">{small}</p></li>)}
          </ul>
        )}
        <p className="mt-3 text-sm font-semibold text-slate-800">{COPY.ribbon.map((r) => `✓ ${r}`).join("  ")}</p>
      </Block>

      <Block id="ways" title="Ways You Can Make An Impact" sub="Explore the different ways volunteers contribute across South Wales.">
        <ul role="list" className="grid gap-3 sm:grid-cols-2">{WAYS.map((w) => <li key={w.title} className={card}><h3 className="font-heading text-lg font-bold text-navy-shell">{w.title}</h3><p className="mt-1 text-slate-700">{w.text}</p></li>)}</ul>
      </Block>

      <Block id="how" title="How It Works" sub="A simple, hassle-free path from community contribution to verified UK experience." tint>
        <p className="mb-4 font-semibold text-navy-shell">🤝 Register ➔ ✅ Choose Task ➔ ⏱️ Log Hours ➔ 🎓 Gain Skills ➔ 📜 Earn Reference ➔ 🚀 Grow Career</p>
        <ol className="grid gap-3 sm:grid-cols-2">{STEPS.map((s, i) => <li key={s.title} className={card}><h3 className="font-heading font-bold text-navy-shell">Step {i + 1}: {s.title}</h3><p className="mt-1 text-slate-700">{s.text}</p></li>)}</ol>
      </Block>

      <Block id="tasks" title="Volunteer Opportunities" sub="Flexible volunteer opportunities across Greater Swansea, Neath Port Talbot, and Carmarthenshire.">
        <OppFeed apiBase={apiBase} />
      </Block>

      <Block id="references" title="Career References & Certification Centre" sub="Build recognised UK experience that directly supports future employment." tint>
        <ul role="list" className="grid gap-3 sm:grid-cols-3">{TIER_TEXT.map((t) => <li key={t.title} className={card}><h3 className="font-heading font-bold text-navy-shell">{t.icon} {t.title}</h3><p className="mt-1 text-slate-700">{t.text}</p></li>)}</ul>
        <p className="mt-3 text-sm text-slate-800">Earned badges can be added to your CV in the Jobs, Skills & Career Hub. Download any certificate as a PDF from your dashboard.</p>
        <A href="/volunteer/dashboard" className={`${btnOutline} mt-3`}>Open my dashboard</A>
      </Block>

      <Block id="skills" title="Peer Skill Exchange & Time Bank" sub="Exchange academic proofreading, language practice, CV reviews, and digital skills using Time Bank Credits.">
        <ul role="list" className="grid gap-3 sm:grid-cols-3">
          <li className={card}><h3 className="font-bold text-navy-shell">Offer a Skill</h3><p className="text-slate-700">Share what you are good at.</p></li>
          <li className={card}><h3 className="font-bold text-navy-shell">Request a Skill</h3><p className="text-slate-700">Find someone offering what you need.</p></li>
          <li className={card}><h3 className="font-bold text-navy-shell">Time Bank Credit</h3><p className="text-slate-700">Complete the 1-hour session, approve in-app, and 1 credit is transferred.</p></li>
        </ul>
        <A href="/volunteer/skills" className={`${btnOutline} mt-3`}>Open the Time Bank</A>
      </Block>

      <Block id="ukvi" title="Student Visa Compliance Support Framework" sub="Built-in automated safeguards helping student volunteers track UKVI work limits." tint>
        <ul role="list" className="list-disc space-y-1 pl-5 text-slate-800">
          <li>Term-time tracking uses the term dates held by BayConnect admins.</li>
          <li>At 17 hours a week of part-time work plus volunteering, an amber warning shows.</li>
          <li>At 19.5 hours, new field tasks lock automatically.</li>
        </ul>
        <p role="note" className="mt-3 rounded-xl border-2 border-amber-600 bg-amber-50 p-3 text-sm font-semibold text-amber-950">{COPY.compliance}</p>
      </Block>

      <Block id="champions" title="Community Champions, Local Teams & Impact Wall" sub="Celebrating top volunteers, local regional teams, and real stories of neighborly care across South Wales.">
        {b.ok && (
          <>
            <ul role="list" className="grid gap-3 sm:grid-cols-3">
              {([["SA1", "Swansea Central"], ["SA8", "Neath Port Talbot"], ["SA14", "Carmarthenshire"]] as const).map(([k, name]) => (
                <li key={k} className={card}><p className="font-bold text-navy-shell">📍 {k} {name} Team</p><p className="text-slate-700">{b.data.teams[k]} volunteer{b.data.teams[k] === 1 ? "" : "s"}</p></li>
              ))}
            </ul>
            <h3 className="mt-5 font-heading text-lg font-bold text-navy-shell">Monthly Leaderboard (Identity Protected)</h3>
            {b.data.top.length === 0 ? <p className="text-slate-700">No one has opted in with hours this month yet.</p> : (
              <ol className="mt-2 space-y-1 text-slate-900">{b.data.top.map((t) => <li key={t.rank}>{["🥇", "🥈", "🥉"][t.rank - 1]} {t.label} — {t.hours} Hours Logged</li>)}</ol>
            )}
          </>
        )}
        {g.ok && g.data.items.length > 0 && (
          <>
            <h3 className="mt-5 font-heading text-lg font-bold text-navy-shell">Anonymous Wall of Gratitude</h3>
            <ul role="list" className="mt-2 grid gap-3 sm:grid-cols-3">
              {g.data.items.map((x) => <li key={x.id} className={card}><p className="italic text-slate-800">&ldquo;{x.message}&rdquo;</p><p className="mt-2 text-xs font-semibold text-slate-700">{x.badge}{x.packageName ? ` • ${x.packageName}` : ""}</p></li>)}
            </ul>
          </>
        )}
      </Block>

      <Block id="verify" title="Certificate Verification Portal" sub="Employers, universities, and housing agents can verify BayConnect reference credentials instantly." tint>
        <VerifyForm />
      </Block>

      <Block id="ecosystem" title="Connected BayConnect Ecosystem Services" sub="One Account. One Pass. One Community. Volunteer work connects directly with every BayConnect service.">
        <ul role="list" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ECOSYSTEM.map((e) => <li key={e.title}><A href={e.href} className={`${card} card-lift flex h-full min-h-12 flex-col`}><span className="font-bold text-navy-shell">{e.icon} {e.title}</span><span className="text-sm text-slate-700">{e.text}</span></A></li>)}
        </ul>
      </Block>

      <Block id="faq" title="Frequently Asked Questions" tint><Faq items={FAQ} /></Block>
    </main>
  );
}
