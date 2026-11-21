import { AdminPortal } from "@/components/AdminPortal";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata = { title: "Portal Admin" };

export default function AdminPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <AdminPortal />
      </main>
      <SiteFooter />
    </>
  );
}
