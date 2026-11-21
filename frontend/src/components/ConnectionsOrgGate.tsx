"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { MeResponse } from "@/lib/types";
import { ConnectionsManager } from "@/components/ConnectionsManager";
import { Loading } from "@/components/ui";

/** Connections require an organization context (org-scoped connections). */
export function ConnectionsOrgGate() {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get<MeResponse>("/auth/me")).data,
    retry: false,
  });

  if (me.isLoading) return <Loading />;

  const orgId = me.data?.organizations[0]?.id;

  if (!orgId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-medium text-slate-700">Belum tergabung di organisasi</p>
        <p className="mt-1 text-sm text-slate-500">
          Buat atau bergabung dengan organisasi untuk mengelola koneksi bisnis.
        </p>
      </div>
    );
  }

  return <ConnectionsManager orgId={orgId} />;
}
