import { ConnectionsOrgGate } from "@/components/ConnectionsOrgGate";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";

export const metadata = { title: "Koneksi Bisnis" };

export default function ConnectionsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <ConnectionsOrgGate />
      </main>
      <SiteFooter />
    </>
  );
}
