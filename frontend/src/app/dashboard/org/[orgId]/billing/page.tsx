import { Suspense } from "react";
import { BillingManager } from "@/components/BillingManager";
import { OrgNav, Loading } from "@/components/ui";

// Private dashboard route: blocking render, no prerender caching.
export const instant = false;

export default async function BillingPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <main className="flex-1 bg-slate-50 pb-16">
      <div className="mx-auto max-w-5xl px-4 pt-8">
        <OrgNav orgId={orgId} active="billing" />
      </div>
      <Suspense fallback={<Loading />}>
        <BillingManager orgId={orgId} />
      </Suspense>
    </main>
  );
}
