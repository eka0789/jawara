"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { DashboardHeader, EmptyState, Loading } from "@/components/ui";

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

  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await api.get<{ data: Notification[] }>("/notifications")).data,
  });

  const markRead = useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const markAll = useMutation({
    mutationFn: () => api.post("/notifications/read-all"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <DashboardHeader
        title="Notifikasi"
        actions={
          <button onClick={() => markAll.mutate()} disabled={markAll.isPending} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-50">
            Tandai semua terbaca
          </button>
        }
      />
      {notifications.isLoading ? (
        <Loading />
      ) : (notifications.data?.length ?? 0) === 0 ? (
        <EmptyState title="Tidak ada notifikasi" />
      ) : (
        <div className="space-y-2">
          {notifications.data!.map((n) => (
            <button
              key={n.id}
              onClick={() => !n.read_at && markRead.mutate(n.id)}
              className={`w-full rounded-xl border p-4 text-left transition ${
                n.read_at ? "border-slate-200 bg-white" : "border-amber-300 bg-amber-50"
              }`}
            >
              <p className="font-medium text-[#0B1F3A]">{n.title}</p>
              {n.body && <p className="mt-1 text-sm text-slate-600">{n.body}</p>}
              <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
