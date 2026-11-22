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
          {/* Audit a11y: halaman sebelumnya tanpa h1 (hierarki mulai di h2). */}
          <h1 className="mb-4 text-xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-2xl">
            Asisten AI JAWARA
          </h1>
          <AiAssistantPanel orgId={orgId} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
