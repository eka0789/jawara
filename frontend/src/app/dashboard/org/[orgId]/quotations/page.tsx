import { Suspense } from "react";
import { OpportunityManager } from "@/components/procurement/OpportunityManager";
import { OrgNav, Loading } from "@/components/ui";

// Private dashboard route: blocking render, no prerender caching.
export const instant = false;

// Supplier quotations live in the same manager (list section).
export default async function QuotationsPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <main className="flex-1 bg-slate-50 pb-16">
      <div className="mx-auto max-w-5xl px-4 pt-8">
        <OrgNav orgId={orgId} active="quotations" />
      </div>
      <Suspense fallback={<Loading />}>
        <OpportunityManager orgId={orgId} />
      </Suspense>
    </main>
  );
}
