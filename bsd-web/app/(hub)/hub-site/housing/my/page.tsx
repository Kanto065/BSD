import type { Metadata } from "next";
import MyHousing from "@/components/housing/MyHousing";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Housing | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="mb-5 font-heading text-3xl font-bold text-navy-shell">My Housing</h1>
      <MyHousing apiBase={publicApiBase()} />
    </main>
  );
}
