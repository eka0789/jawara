import { Suspense } from "react";
import { CatalogManager } from "@/components/CatalogManager";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Loading, OrgNav } from "@/components/ui";

export const instant = false;

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <>
      <SiteHeader />
      <OrgNav orgId={orgId} active="catalog" />
      <main id="main-content" className="flex-1 bg-[#F8F7F4] pb-16">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
              <Loading label="Memuat katalog produk & jasa..." />
            </div>
          }
        >
          <CatalogManager orgId={orgId} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
