import { Suspense } from "react";
import { ProfileManager } from "@/components/ProfileManager";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Loading, OrgNav } from "@/components/ui";

export const instant = false;

export default async function OrganizationDashboardPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <>
      <SiteHeader />
      <OrgNav orgId={orgId} active="profil" />
      <main id="main-content" className="flex-1 bg-[#F8F7F4] pb-16">
        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
              <Loading label="Memuat profil bisnis..." />
            </div>
          }
        >
          <ProfileManager orgId={orgId} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
