"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import type { MeResponse } from "@/lib/types";
import { MessageCenter } from "@/components/MessageCenter";
import { btnPrimary, EmptyState, ErrorState, Loading } from "@/components/ui";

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

  if (me.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Loading label="Memuat akun..." />
      </div>
    );
  }

  if (me.isError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <ErrorState
          title="Gagal memuat akun"
          body="Silakan masuk kembali untuk mengakses pesan."
          onRetry={() => me.refetch()}
        />
      </div>
    );
  }

  const orgId = orgIdOverride ?? me.data?.organizations[0]?.id;

  if (!orgId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <EmptyState
          title="Belum tergabung di organisasi"
          body="Buat atau bergabung dengan organisasi bisnis terlebih dahulu untuk menggunakan fitur pesan."
          action={
            <Link href="/dashboard/organization/new" className={btnPrimary}>
              Buat Organisasi
            </Link>
          }
        />
      </div>
    );
  }

  return <MessageCenter orgId={orgId} conversationId={conversationId} />;
}
