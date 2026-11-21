import { AdminPortal } from "@/components/AdminPortal";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata = { title: "Portal Admin" };

export default function AdminPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        <AdminPortal />
      </main>
      <SiteFooter />
    </>
  );
}
