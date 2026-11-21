import { NotificationCenter } from "@/components/NotificationCenter";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata = { title: "Notifikasi" };

export default function NotificationsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <NotificationCenter />
      </main>
      <SiteFooter />
    </>
  );
}
