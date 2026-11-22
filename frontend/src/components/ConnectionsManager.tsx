"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  Alert,
  DashboardHeader,
  EmptyState,
  ErrorState,
  Loading,
  StatusBadge,
} from "@/components/ui";

interface Connection {
  id: string;
  status: string;
  direction: "incoming" | "outgoing";
  organization: { id: string; name: string; slug: string } | null;
  connected_at: string | null;
}

// Tier 1 (spec NOW stage): business network connections management.
export function ConnectionsManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const connections = useQuery({
    queryKey: ["connections", orgId],
    queryFn: async () => (await api.get<{ data: Connection[] }>("/connections", orgId)).data,
  });

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "decline" }) =>
      api.post<{ message: string }>(`/connections/${id}/respond`, { action }, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["connections", orgId] });
    },
    onError: (err) =>
      setMessage({ kind: "err", text: err instanceof ApiError ? err.message : "Terjadi kesalahan." }),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Koneksi Bisnis"
        subtitle="Jaringan bisnis terhubung Anda — permintaan masuk, keluar, dan koneksi yang terjalin."
      />
      {message && <Alert kind={message.kind} text={message.text} />}

      {connections.isLoading ? (
        <Loading />
      ) : connections.isError ? (
        // Audit: kegagalan fetch sebelumnya merender empty state menyesatkan
        // "Belum ada koneksi" — tampilkan error + retry.
        <ErrorState
          title="Gagal memuat koneksi"
          body="Pastikan server backend aktif, lalu coba lagi."
          onRetry={() => connections.refetch()}
        />
      ) : (connections.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="Belum ada koneksi"
          body="Hubungkan dengan bisnis lain dari halaman profil mereka di direktori untuk mulai membangun jaringan."
        />
      ) : (
        <div className="space-y-2.5">
          {connections.data!.map((c) => {
            const canRespond = c.status === "pending" && c.direction === "incoming";
            return (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="font-semibold text-[#0B1F3A]">
                    {c.organization?.name ?? "—"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {c.direction === "incoming" ? "Permintaan masuk" : "Permintaan keluar"}
                    {" · "}
                    <StatusBadge status={c.status} />
                    {c.connected_at && <> · terhubung {formatDate(c.connected_at)}</>}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canRespond && (
                    <>
                      <button
                        type="button"
                        onClick={() => respond.mutate({ id: c.id, action: "accept" })}
                        disabled={respond.isPending}
                        className="inline-flex min-h-[36px] items-center rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        Terima
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          // Audit: aksi menolak bersifat destruktif — konfirmasi dulu.
                          if (window.confirm(`Tolak permintaan koneksi dari ${c.organization?.name ?? "bisnis ini"}?`)) {
                            respond.mutate({ id: c.id, action: "decline" });
                          }
                        }}
                        disabled={respond.isPending}
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Tolak
                      </button>
                    </>
                  )}
                  {c.organization && (
                    <Link
                      href={`/directory/${c.organization.slug}`}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Lihat Profil
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
