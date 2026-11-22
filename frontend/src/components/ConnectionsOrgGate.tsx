"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { api, ApiError } from "@/lib/api";
import type { MeResponse } from "@/lib/types";
import { ConnectionsManager } from "@/components/ConnectionsManager";
import { ErrorState, Loading } from "@/components/ui";

/** Connections require an organization context (org-scoped connections). */
export function ConnectionsOrgGate() {
  const router = useRouter();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get<MeResponse>("/auth/me")).data,
    retry: false,
  });

  // Audit: sesi berakhir (401) sebelumnya merender pesan menyesatkan
  // "Belum tergabung di organisasi" — arahkan ke login.
  useEffect(() => {
    if (me.isError && me.error instanceof ApiError && me.error.status === 401) {
      router.push("/login");
    }
  }, [me.isError, me.error, router]);

  if (me.isLoading) return <Loading />;

  if (me.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          title="Gagal memuat data akun"
          body="Pastikan Anda sudah masuk dan server backend aktif."
          onRetry={() => me.refetch()}
        />
      </div>
    );
  }

  const orgId = me.data?.organizations[0]?.id;

  if (!orgId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <p className="font-medium text-slate-700">Belum tergabung di organisasi</p>
        <p className="mt-1 text-sm text-slate-500">
          Buat atau bergabung dengan organisasi untuk mengelola koneksi bisnis.
        </p>
      </div>
    );
  }

  return <ConnectionsManager orgId={orgId} />;
}
