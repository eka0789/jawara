import { Suspense } from "react";
import { RfqManager } from "@/components/procurement/RfqManager";
import { OrgNav, Loading } from "@/components/ui";

// Private dashboard route: blocking render, no prerender caching.
export const instant = false;

// Server wrapper resolves params; client component streams (AD-9/cacheComponents).
export default async function RfqsPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <main className="flex-1 bg-slate-50 pb-16">
      <div className="mx-auto max-w-5xl px-4 pt-8">
        <OrgNav orgId={orgId} active="rfq" />
      </div>
      <Suspense fallback={<Loading />}>
        <RfqManager orgId={orgId} />
      </Suspense>
    </main>
  );
}
