"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Alert, DashboardHeader, EmptyState, Loading } from "@/components/ui";

interface Conversation {
  id: string;
  counterpart: { id: string; name: string; slug: string } | null;
  side: string;
  last_message_at: string | null;
  unread_count: number;
}

interface Message {
  id: string;
  body: string;
  created_at: string;
  sender: { id: string; name: string };
  attachments: { id: string; original_name: string; path: string }[];
}

// Message center (FR-7): conversation list + thread view + send.
export function MessageCenter({ orgId, conversationId }: { orgId: string; conversationId?: string }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const conversations = useQuery({
    queryKey: ["conversations", orgId],
    queryFn: async () => (await api.get<{ data: Conversation[] }>("/conversations", orgId)).data,
  });

  const thread = useQuery({
    queryKey: ["messages", conversationId, orgId],
    queryFn: async () => (await api.get<{ data: Message[] }>(`/conversations/${conversationId}/messages`, orgId)).data,
    enabled: !!conversationId,
  });

  const send = useMutation({
    mutationFn: (payload: { body: string }) =>
      api.post<{ message: string }>(`/conversations/${conversationId}/messages`, payload, orgId),
    onSuccess: () => {
      setBody("");
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId, orgId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const markRead = useMutation({
    mutationFn: () => api.post(`/conversations/${conversationId}/read`, {}, orgId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations", orgId] }),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <DashboardHeader title="Pesan" />
      {message && <Alert kind={message.kind} text={message.text} />}

      {conversationId ? (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-4">
            <a href={`/dashboard/messages`} className="text-sm font-medium text-amber-600">← Semua percakapan</a>
          </div>
          <div className="max-h-[24rem] space-y-3 overflow-y-auto p-4">
            {thread.isLoading ? (
              <Loading />
            ) : (
              thread.data?.map((m) => (
                <div key={m.id} className="flex flex-col">
                  <p className="text-xs text-slate-400">
                    {m.sender.name} · {formatDateTime(m.created_at)}
                  </p>
                  <div className="mt-1 max-w-lg rounded-xl bg-slate-100 px-4 py-2.5 text-sm text-slate-800">
                    {m.body}
                    {m.attachments?.map((a) => (
                      <p key={a.id} className="mt-1 text-xs text-sky-600">📎 {a.original_name}</p>
                    ))}
                  </div>
                </div>
              ))
            )}
            {(thread.data?.length ?? 0) === 0 && !thread.isLoading && <p className="text-sm text-slate-500">Belum ada pesan.</p>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (body.trim()) {
                send.mutate({ body });
                markRead.mutate();
              }
            }}
            className="flex gap-2 border-t border-slate-100 p-4"
          >
            <input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Tulis pesan…"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
            <button type="submit" disabled={send.isPending || !body.trim()} className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              Kirim
            </button>
          </form>
        </div>
      ) : conversations.isLoading ? (
        <Loading />
      ) : (conversations.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="Belum ada percakapan"
          body="Percakapan dengan buyer/supplier dimulai dari halaman profil perusahaan atau detail RFQ."
        />
      ) : (
        <div className="space-y-2">
          {conversations.data!.map((c) => (
            <a
              key={c.id}
              href={`/dashboard/messages/${c.id}`}
              onClick={() => c.unread_count > 0 && markRead.mutate()}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-amber-400/60"
            >
              <div>
                <p className="font-medium text-[#0B1F3A]">{c.counterpart?.name ?? "—"}</p>
                <p className="text-xs text-slate-500">
                  {c.side === "buyer" ? "Anda sebagai pembeli" : "Anda sebagai supplier"} · {formatDateTime(c.last_message_at)}
                </p>
              </div>
              {c.unread_count > 0 && (
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-bold text-[#0B1F3A]">{c.unread_count}</span>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function handleError(err: unknown, setMessage: (m: { kind: "ok" | "err"; text: string }) => void) {
  if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
  else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
}
