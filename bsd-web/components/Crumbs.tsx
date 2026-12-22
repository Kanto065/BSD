import Link from "next/link";

/** "Home > Categories > Restaurants". The last entry is the current page. */
export default function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
        {items.map((c, i) => (
          <li key={c.label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">&gt;</span>}
            {c.href ? <Link href={c.href} className="inline-flex min-h-11 items-center font-medium text-brand-blue hover:underline">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
