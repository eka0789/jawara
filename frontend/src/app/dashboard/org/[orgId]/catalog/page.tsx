import { Suspense } from "react";
import { CatalogManager } from "@/components/CatalogManager";
import { OrgNav, Loading } from "@/components/ui";

// Private dashboard route: blocking render, no prerender caching.
export const instant = false;

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <main className="flex-1 bg-slate-50 pb-16">
      <div className="mx-auto max-w-5xl px-4 pt-8">
        <OrgNav orgId={orgId} active="catalog" />
      </div>
      <Suspense fallback={<Loading />}>
        <CatalogManager orgId={orgId} />
      </Suspense>
    </main>
  );
}
