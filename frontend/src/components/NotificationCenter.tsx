"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import {
  btnSecondary,
  DashboardHeader,
  EmptyState,
  ErrorState,
  Loading,
} from "@/components/ui";
import { useState } from "react";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

// Notification center (FR-7).
export function NotificationCenter() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [actionError, setActionError] = useState<string | null>(null);

  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: async () =>
      (await api.get<{ data: Notification[] }>("/notifications")).data,
  });

  function onMutationError(err: unknown) {
    setActionError(
      err instanceof ApiError ? err.message : "Tidak dapat terhubung ke server.",
    );
  }

  const markRead = useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: onMutationError,
  });

  const markAll = useMutation({
    mutationFn: () => api.post("/notifications/read-all"),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: onMutationError,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Notifikasi"
        subtitle="Pembaruan aktivitas RFQ, penawaran, Purchase Order, dan status verifikasi."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className={btnSecondary}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => markAll.mutate()}
              disabled={markAll.isPending || (notifications.data?.length ?? 0) === 0}
              className={btnSecondary}
            >
              {markAll.isPending ? "Memproses..." : "Tandai Semua Terbaca"}
            </button>
          </div>
        }
      />

      {actionError && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700">
          {actionError}
        </p>
      )}

      {notifications.isLoading ? (
        <Loading label="Memuat notifikasi..." />
      ) : notifications.isError ? (
        <ErrorState
          title="Gagal memuat notifikasi"
          onRetry={() => notifications.refetch()}
        />
      ) : (notifications.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="Tidak ada notifikasi"
          body="Semua pembaruan transaksi dan status verifikasi akan tampil di sini."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.data!.map((n) => {
            const unread = !n.read_at;
            return (
              // Audit a11y: <p> di dalam <button> tidak valid — pakai div
              // berperan tombol dengan span. Navigasi internal pakai router
              // (sebelumnya full page reload via window.location).
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (unread) markRead.mutate(n.id);
                  if (n.link) router.push(n.link);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (unread) markRead.mutate(n.id);
                    if (n.link) router.push(n.link);
                  }
                }}
                className={`w-full cursor-pointer rounded-xl border p-4 text-left transition sm:p-5 ${
                  unread
                    ? "border-amber-300 bg-amber-50/70 hover:bg-amber-50"
                    : "border-[#E5E2DC] bg-white hover:bg-[#F8F7F4]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-bold text-[#0B1F3A]">{n.title}</p>
                  {unread && (
                    <span className="shrink-0 rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[11px] font-semibold text-white">
                      Belum dibaca
                    </span>
                  )}
                </div>
                {n.body && (
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {n.body}
                  </p>
                )}
                <p className="mt-2 text-xs font-medium text-slate-600">
                  {formatDateTime(n.created_at)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
