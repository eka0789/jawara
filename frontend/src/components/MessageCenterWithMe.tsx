"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { MeResponse } from "@/lib/types";
import { MessageCenter } from "@/components/MessageCenter";
import { Loading } from "@/components/ui";

/**
 * Messaging needs an organization context (org-scoped conversations).
 * Resolves the active org from /auth/me; conversationId comes from the
 * server page when viewing a thread.
 */
export function MessageCenterWithMe({
  orgIdOverride,
  conversationId,
}: {
  orgIdOverride?: string;
  conversationId?: string;
}) {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get<MeResponse>("/auth/me")).data,
    retry: false,
  });

  if (me.isLoading) return <Loading />;

  const orgId = orgIdOverride ?? me.data?.organizations[0]?.id;

  if (!orgId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-medium text-slate-700">Belum tergabung di organisasi</p>
        <p className="mt-1 text-sm text-slate-500">Buat atau bergabung dengan organisasi untuk menggunakan pesan.</p>
      </div>
    );
  }

  return <MessageCenter orgId={orgId} conversationId={conversationId} />;
}
