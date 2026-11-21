import { NotificationCenter } from "@/components/NotificationCenter";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata = { title: "Notifikasi" };

export default function NotificationsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        <NotificationCenter />
      </main>
      <SiteFooter />
    </>
  );
}
