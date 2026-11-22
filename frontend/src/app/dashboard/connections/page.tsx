import { ConnectionsOrgGate } from "@/components/ConnectionsOrgGate";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";

export const metadata = { title: "Koneksi Bisnis" };

export default function ConnectionsPage() {
  return (
    <>
      <SiteHeader />
      {/* Audit: skip link menarget #main-content — halaman ini satu-satunya
          yang tidak memakai id tersebut + bg menyimpang dari token lain. */}
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        <ConnectionsOrgGate />
      </main>
      <SiteFooter />
    </>
  );
}
