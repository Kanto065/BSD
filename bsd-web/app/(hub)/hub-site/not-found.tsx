import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell sm:text-4xl">Page not found</h1>
      <Link href="/" className="press mt-6 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell">
        Back to BayConnect home
      </Link>
    </main>
  );
}
