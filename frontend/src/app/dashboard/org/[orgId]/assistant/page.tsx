import { AiAssistantPanel } from "@/components/ai/AiAssistantPanel";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { OrgNav } from "@/components/ui";

export const instant = false;

export default async function AssistantPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <>
      <SiteHeader />
      <OrgNav orgId={orgId} active="assistant" />
      <main id="main-content" className="flex-1 bg-[#F8F7F4] pb-16">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <AiAssistantPanel orgId={orgId} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
