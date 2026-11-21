import { MessageCenterWithMe } from "@/components/MessageCenterWithMe";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

// Private dashboard route: blocking render, no prerender caching.
export const instant = false;

export const metadata = { title: "Percakapan" };

export default async function ConversationThreadPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        <MessageCenterWithMe conversationId={conversationId} />
      </main>
      <SiteFooter />
    </>
  );
}
