import { publicApiBase } from "@/lib/api";
import RequestForm from "@/components/care/RequestForm";
import { CarePage } from "@/components/care/ui";

// Read at request time so the browser gets the API address of the running deployment.
export const dynamic = "force-dynamic";
export const metadata = { title: "Request Confidential Support | BayConnect Care" };

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string; contact?: string }> }) {
  const { category, contact } = await searchParams;
  return (
    <CarePage title="Confidential Care & Festivity Request" lead="Four short steps. No documents, and nothing you enter appears on any public list.">
      <RequestForm apiBase={publicApiBase()} initialCategory={category} initialContact={contact} />
    </CarePage>
  );
}
