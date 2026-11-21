import { MessageCenterWithMe } from "@/components/MessageCenterWithMe";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata = { title: "Pesan" };

export default function MessagesPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <MessageCenterWithMe />
      </main>
      <SiteFooter />
    </>
  );
}
