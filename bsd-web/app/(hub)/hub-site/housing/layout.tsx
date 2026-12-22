import OfflineBanner from "@/components/OfflineBanner";

// The hub worker already keeps the pages a person has opened. This says so when the signal goes.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <><OfflineBanner text="You are offline. Showing cached listings" />{children}</>;
}
