import PortalPage from "@/components/portal/PortalPage";

// Rendered per request so the browser gets the API address of the running deployment.
export const dynamic = "force-dynamic";

export default function Page() {
  return <PortalPage variant="NEWCOMER" />;
}
