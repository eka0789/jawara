import { Suspense } from "react";
import { ProfileManager } from "@/components/ProfileManager";

// Server wrapper resolves the route param; the interactive profile manager
// is a client component streamed after shell render (AD-9).
export default function OrganizationDashboardPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  // Suspense is required under cacheComponents: the client profile manager
  // performs runtime data access that must not block prerender.
  return (
    <Suspense fallback={<ShellFallback />}>
      <ProfileManagerWrapper />
    </Suspense>
  );

  async function ProfileManagerWrapper() {
    const { orgId } = await params;
    return <ProfileManager orgId={orgId} />;
  }
}

function ShellFallback() {
  return (
    <main className="flex-1 bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </main>
  );
}
