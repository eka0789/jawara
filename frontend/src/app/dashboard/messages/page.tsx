import { MessageCenterWithMe } from "@/components/MessageCenterWithMe";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const metadata = { title: "Pesan" };

export default function MessagesPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        <MessageCenterWithMe />
      </main>
      <SiteFooter />
    </>
  );
}
